import test from 'node:test';
import assert from 'node:assert/strict';
import { ajusta, envio, opcoes } from '../src/ritmos.js';

const base = { modo: 'botoes', tema: 'nightmare', inicio: 0, duracao: 60,
  nome_musica: 'TEST', banda: 'TEST', slogan: 'TEST' };

test('MCP and panel accept all five difficulty values', async () => {
  for (const dificuldade of ['facil', 'normal', 'medio', 'dificil', 'progressivo']) {
    const o = { ...base, dificuldade };
    assert.equal(envio.opcoes.parse(o).dificuldade, dificuldade);
    let saved;
    const env = { DB: { prepare(sql) { return { bind(...args) {
      return { first: async () => ({ opcoes: JSON.stringify(base), publicacao: '{}', pronto_em: null }),
        run: async () => { assert.match(sql, /^UPDATE ritmos/); saved = JSON.parse(args[0]); } };
    } }; } } };
    await ajusta(env, 'test-botoes', { opcoes: o });
    assert.equal(saved.dificuldade, dificuldade);
  }
  assert.equal(opcoes.safeParse({ ...base, dificuldade: 'invalid' }).success, false);
});
