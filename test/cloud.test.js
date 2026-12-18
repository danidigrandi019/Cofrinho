import {test} from 'node:test';
import assert from 'node:assert/strict';
import {vault, Conflict, LoginRequired} from '../src/cloud.js';

const auth = {token:async () => ({data:{token:'test'}})};
const blank = {version:1, goal:null, items:[]};

test('leitura usa o usuário da sessão e não usa cache',async () => {
  const db = vault(auth,'owner',async (url, options) => {
    assert.equal(options.headers.Authorization,'Bearer test');
    assert.equal(options.cache,'no-store');
    assert.equal(url.searchParams.get('owner_id'),'eq.owner');
    return Response.json([]);
  });
  assert.equal(await db.read(),undefined);
});

test('criação, alteração e recuperação de backup',async () => {
  const db = vault(auth,'owner',async (url,options) => {
    const body = JSON.parse(options.body);
    if (options.method === 'POST') {
      assert.deepEqual(body,{owner_id:'owner',payload:blank});
      return Response.json([{revision:1}],{status:201});
    }
    assert.equal(options.method,'PATCH');
    assert.equal(url.searchParams.get('owner_id'),'eq.owner');
    assert.equal(url.searchParams.get('revision'),'eq.1');
    assert.deepEqual(body.recovery,blank);
    return Response.json([{revision:2}]);
  });
  assert.equal(await db.save(0,blank),1);
  assert.equal(await db.save(1,blank,blank),2);
});

test('concorrência não sobrescreve uma versão mais recente',async () => {
  await assert.rejects(vault(auth,'a',async()=>Response.json([])).save(1,blank), Conflict);
  await assert.rejects(vault(auth,'a',async()=>new Response(null,{status:409})).save(0,blank), Conflict);
});

test('sem sessão ou token válido, não confirma gravações',async () => {
  const guest = {token:async()=>({data:null})};
  await assert.rejects(vault(guest,'a',()=>assert.fail()).read(), LoginRequired);
  await assert.rejects(vault(auth,'a',async()=>new Response(null,{status:401})).save(1,blank), LoginRequired);
  await assert.rejects(vault(auth,'a',async()=>new Response(null,{status:503})).save(1,blank));
});
