import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze,csv} from './docs/analyze.js'
import {readFileSync} from 'node:fs'
const one=s=>analyze(s).comments[0]
test('demo',()=>{
 const {comments}=analyze(readFileSync('docs/contoh.csv','utf8'))
 assert.equal(comments.length,10)
 assert.equal(comments.filter(c=>c.question&&c.status==='Belum dibalas').length,3)
})
test('BOM, quotes, multiline',()=>assert.equal(one('\uFEFFkomentar,replied\r\n"a, ""b""\nc",ya').text,'a, "b"\nc'))
test('missing metadata',()=>assert.equal(one('text\nKapan?').status,'Tidak diketahui'))
test('explicit reply',()=>assert.equal(one('comment;replied\nKapan;tidak').status,'Belum dibalas'))
test('negation',()=>assert.equal(one('text\ntidak bagus').sentiment,'Negatif'))
test('mixed',()=>assert.equal(one('text\nkeren tapi gagal').sentiment,'Campuran'))
test('topic',()=>assert.equal(one('text\nrefund').topic,'Pembayaran'))
test('malformed',()=>{for(const x of ['','id\na','text\n"abc','text\na,b'])assert.throws(()=>analyze(x))})
test('spreadsheet escaping',()=>assert.ok(csv([one('text\n=2+3')]).includes("'=2+3")))
test('dedup',()=>assert.equal(analyze('text,thread,role,id,at\na,x,customer,1,0\na,x,customer,1,0').duplicates,1))
