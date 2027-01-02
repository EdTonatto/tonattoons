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


test('Finger Rhythm accepts and persists audio and custom phases', async () => {
  const finger={...base,modo:'finger',tema:'auto',finger_audio:'16bit',finger_fases:[
    {dedos:3,velocidade:'calma',peso:1,tema:'floresta'},
    {dedos:4,velocidade:'rapida',peso:2,tema:'cosmos'}
  ]};
  assert.deepEqual(envio.opcoes.parse(finger),finger);
  assert.equal(opcoes.safeParse({...finger,finger_audio:'invalid'}).success,false);
  assert.equal(opcoes.safeParse({...finger,finger_fases:[{dedos:2,velocidade:'calma'}]}).success,false);
  assert.equal(opcoes.safeParse({...finger,finger_fases:[]}).success,false);
  let saved;
  const env={DB:{prepare(sql){return {bind(...args){return {
    first:async()=>({opcoes:JSON.stringify(base),publicacao:'{}',pronto_em:null}),
    run:async()=>{assert.match(sql,/^UPDATE ritmos/);saved=JSON.parse(args[0]);}
  };}};}}};
  await ajusta(env,'test-finger',{opcoes:finger});
  assert.deepEqual(saved,finger);
});
