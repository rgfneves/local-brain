import { ipcMain, net } from 'electron';
import { getDb } from './database';

const broadcast = (channel: string) => {
  import('electron').then(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows().forEach(w => w.webContents.send(channel));
  });
};

export const setupIpcHandlers = () => {
  // ── Pessoas ──────────────────────────────────────────────────────────────
  ipcMain.handle('get-pessoas', () => {
    return getDb().prepare('SELECT * FROM pessoas ORDER BY nome ASC').all();
  });

  ipcMain.handle('create-pessoa', (_, { nome, tag, info_rapida }) => {
    const result = getDb()
      .prepare('INSERT INTO pessoas (nome, tag, info_rapida) VALUES (?, ?, ?)')
      .run(nome, tag ?? null, info_rapida ?? null);
    broadcast('pessoas-updated');
    return { id: result.lastInsertRowid, nome, tag, info_rapida };
  });

  ipcMain.handle('update-pessoa', (_, { id, nome, tag, info_rapida }) => {
    getDb()
      .prepare('UPDATE pessoas SET nome = ?, tag = ?, info_rapida = ? WHERE id = ?')
      .run(nome, tag ?? null, info_rapida ?? null, id);
    broadcast('pessoas-updated');
    return { success: true };
  });

  ipcMain.handle('delete-pessoa', (_, id: number) => {
    const db = getDb();
    db.transaction(() => {
      db.prepare('DELETE FROM participantes WHERE pessoa_id = ?').run(id);
      db.prepare('DELETE FROM pessoas WHERE id = ?').run(id);
    })();
    broadcast('pessoas-updated');
    broadcast('notas-updated');
    return { success: true };
  });

  // ── Notas ─────────────────────────────────────────────────────────────────
  ipcMain.handle('get-notas', () => {
    return getDb().prepare('SELECT * FROM notas ORDER BY timestamp DESC').all();
  });

  ipcMain.handle('get-notas-by-pessoa', (_, pessoaId: number) => {
    return getDb()
      .prepare(`
        SELECT n.* FROM notas n
        INNER JOIN participantes p ON p.nota_id = n.id
        WHERE p.pessoa_id = ?
        ORDER BY n.timestamp DESC
      `)
      .all(pessoaId);
  });

  ipcMain.handle('get-participantes-by-nota', (_, notaId: number) => {
    return getDb()
      .prepare(`
        SELECT p.id, p.nome, p.tag, pt.relacao_tipo
        FROM pessoas p
        INNER JOIN participantes pt ON pt.pessoa_id = p.id
        WHERE pt.nota_id = ?
      `)
      .all(notaId);
  });

  ipcMain.handle('create-nota', (_, { titulo, conteudo, resumo_ia, tipo, topicos, participantes }) => {
    const db = getDb();
    const insertNota = db.prepare(
      'INSERT INTO notas (titulo, conteudo, resumo_ia, tipo, topicos) VALUES (?, ?, ?, ?, ?)'
    );
    const insertParticipante = db.prepare(
      'INSERT INTO participantes (nota_id, pessoa_id, relacao_tipo) VALUES (?, ?, ?)'
    );

    let novaNotaId: number | bigint = 0;

    db.transaction(() => {
      const info = insertNota.run(
        titulo ?? null,
        conteudo,
        resumo_ia ?? null,
        tipo ?? 'simples',
        topicos ?? null
      );
      novaNotaId = info.lastInsertRowid;

      if (participantes && Array.isArray(participantes)) {
        for (const p of participantes) {
          insertParticipante.run(novaNotaId, p.pessoa_id, p.relacao_tipo);
        }
      }
    })();

    broadcast('notas-updated');
    return { id: novaNotaId, success: true };
  });

  ipcMain.handle('update-nota', (_, { id, titulo, conteudo, resumo_ia, tipo, topicos, participantes }) => {
    const db = getDb();
    db.transaction(() => {
      db.prepare(
        'UPDATE notas SET titulo = ?, conteudo = ?, resumo_ia = ?, tipo = ?, topicos = ? WHERE id = ?'
      ).run(titulo ?? null, conteudo, resumo_ia ?? null, tipo ?? 'simples', topicos ?? null, id);

      db.prepare('DELETE FROM participantes WHERE nota_id = ?').run(id);
      if (participantes && Array.isArray(participantes)) {
        const ins = db.prepare('INSERT INTO participantes (nota_id, pessoa_id, relacao_tipo) VALUES (?, ?, ?)');
        for (const p of participantes) {
          ins.run(id, p.pessoa_id, p.relacao_tipo);
        }
      }
    })();
    broadcast('notas-updated');
    return { success: true };
  });

  ipcMain.handle('delete-nota', (_, id: number) => {
    const db = getDb();
    db.transaction(() => {
      db.prepare('DELETE FROM participantes WHERE nota_id = ?').run(id);
      db.prepare('DELETE FROM notas WHERE id = ?').run(id);
    })();
    broadcast('notas-updated');
    return { success: true };
  });

  // ── IA (OpenAI) ──────────────────────────────────────────────────────────
  ipcMain.handle('process-with-ai', async (_, { conteudo, tipo }: { conteudo: string; tipo: 'reuniao' | 'simples' }) => {
    const row = getDb()
      .prepare('SELECT value FROM config WHERE key = ?')
      .get('api_key_openai') as { value: string } | undefined;
    const apiKey = row?.value ?? null;
    if (!apiKey) return { error: 'no_key' };

    const prompt = tipo === 'reuniao'
      ? `Você é um assistente de reuniões. Analise a transcrição abaixo e retorne um JSON com:
- "resumo": bullet points dos principais pontos e decisões (máx. 5 bullets, formato "• ponto")
- "topicos": hashtags relevantes separadas por espaço (ex: "#projeto-alpha #q2 #decisao")

Transcrição:
${conteudo.slice(0, 6000)}

Responda APENAS com o JSON válido, sem markdown.`
      : `Analise a nota abaixo e retorne um JSON com:
- "resumo": resumo em 1-2 frases do conteúdo principal
- "topicos": hashtags relevantes separadas por espaço (ex: "#reuniao #followup")

Nota:
${conteudo.slice(0, 3000)}

Responda APENAS com o JSON válido, sem markdown.`;

    return new Promise((resolve) => {
      const body = JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 512,
      });

      const request = net.request({
        method: 'POST',
        url: 'https://api.openai.com/v1/chat/completions',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
      });

      let data = '';
      request.on('response', (response) => {
        response.on('data', (chunk) => { data += chunk.toString(); });
        response.on('end', () => {
          try {
            const json = JSON.parse(data);
            if (json.error) return resolve({ error: json.error.message ?? 'api_error' });
            const raw = json.choices?.[0]?.message?.content ?? '{}';
            const cleaned = raw.replace(/```json|```/g, '').trim();
            const parsed = JSON.parse(cleaned);
            resolve({ resumo: parsed.resumo ?? '', topicos: parsed.topicos ?? '' });
          } catch (e: any) {
            resolve({ error: `parse_error: ${e.message}` });
          }
        });
        response.on('error', (err: Error) => resolve({ error: err.message }));
      });

      request.on('error', (err) => resolve({ error: err.message }));
      request.write(body);
      request.end();
    });
  });

  // ── Config (API Keys) ────────────────────────────────────────────────────
  ipcMain.handle('get-api-key', (_, provider: string) => {
    const row = getDb()
      .prepare('SELECT value FROM config WHERE key = ?')
      .get(`api_key_${provider}`) as { value: string } | undefined;
    return row?.value ?? null;
  });

  ipcMain.handle('set-api-key', (_, provider: string, key: string) => {
    getDb()
      .prepare('INSERT OR REPLACE INTO config (key, value) VALUES (?, ?)')
      .run(`api_key_${provider}`, key);
    return { success: true };
  });
};
