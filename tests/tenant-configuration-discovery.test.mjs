import assert from 'node:assert/strict';
import test from 'node:test';
import { createArky } from '../dist/index.js';

const TENANT_ID = '2e7a5c91-4f08-4d63-b1c9-8a3f6e0d2b74';

for (const [owner, path, index, scope] of [['zone','zones','zones',{market_id:'market'}], ['taxCategory','tax-categories','tax_categories',{}], ['salesChannel','sales-channels','sales_channels',{status:'archived'}]]) {
  test(`${owner} preserves combined query filters, exact key reads and empty continuations`, async () => {
    const original = globalThis.fetch;
    const calls = [];
    globalThis.fetch = async (url, init) => {
      calls.push({url:new URL(url),init,body:init.body?JSON.parse(init.body):null});
      return new Response(JSON.stringify({items:[],cursor:'next'}),{headers:{'content-type':'application/json'}});
    };
    try {
      const client = createArky({apiUrl:'https://api.example.test',apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA'});
      const api = client.space[owner];
      const filters = {key:'trade',...scope,sort_field:'updated_at',sort_direction:'asc',limit:50,cursor:'previous'};
      assert.deepEqual(await api.find({space_id:TENANT_ID,index,...filters}),{items:[],cursor:'next'});
      assert.equal(calls[0].init.method,'POST');
      assert.equal(calls[0].url.pathname,`/v1/tenants/${TENANT_ID}/${path}/query`);
      assert.deepEqual(calls[0].body,{index,...filters});
      globalThis.fetch = async (url,init) => {
        calls.push({url:new URL(url),init});
        return new Response(JSON.stringify({id:'exact',key:'trade'}),{headers:{'content-type':'application/json'}});
      };
      assert.deepEqual(await api.getByKey({space_id:TENANT_ID,key:'trade'}),{id:'exact',key:'trade'});
      assert.equal(calls[1].url.pathname,`/v1/tenants/${TENANT_ID}/${path}/by-key/trade`);
      for(const status of [403,404,409,503]) {
        let count=0;
        globalThis.fetch=async()=>{count+=1;return new Response(JSON.stringify({message:'failed'}),{status});};
        await assert.rejects(api.getByKey({space_id:TENANT_ID,key:'trade'}),error=>error.statusCode===status);
        assert.equal(count,1);
        await assert.rejects(api.find({space_id:TENANT_ID,index,...filters}),error=>error.statusCode===status);
        assert.equal(count,2);
        await assert.rejects(async()=>api.getByKey({key:'trade'}),TypeError);
        assert.equal(count,2);
      }
    } finally {globalThis.fetch=original;}
  });
}
