import {analyze,csv} from './analyze.js'
const $=id=>document.getElementById(id)
function add(parent,tag,text=''){
  const el=document.createElement(tag)
  el.textContent=text
  parent.append(el)
  return el
}
let data=[], filtered=[], limit=30
const groups=(rows,key)=>[...rows.reduce((m,c)=>m.set(c[key],(m.get(c[key])||0)+1),new Map())].sort((a,b)=>b[1]-a[1])
function chart(id,select,key,label){
  $(id).replaceChildren()
  $(select).replaceChildren(new Option(label,''))
  for(const [name,n] of groups(data,key)){
    $(select).add(new Option(name,name))
    const bar=add($(id),'div')
    bar.className='bar'
    add(bar,'span',name)
    add(bar,'strong',n+' · '+Math.round(n/data.length*100)+'%')
    const p=add(bar,'progress')
    p.max=data.length
    p.value=n
    p.setAttribute('aria-label',name)
  }
}
function render(){
  const q=$('search').value.toLowerCase()
  const r=$('reply').selectedIndex
  filtered=data.filter(c=>c.text.toLowerCase().includes(q)&&
    (!$('tone').value||c.sentiment===$('tone').value)&&
    (!$('topic').value||c.topic===$('topic').value)&&
    (!r||(r===1?c.question:c.question&&c.status===$('reply').value)))
  $('count').textContent=filtered.length+' hasil · Unduhan mengikuti filter'
  $('save').disabled=!filtered.length
  $('list').replaceChildren()
  for(const c of filtered.slice(0,limit)){
    const item=add($('list'),'article')
    add(item,'p',c.text)
    add(item,'small',[c.sentiment,c.topic,...(c.question?['Pertanyaan',c.status]:[])].join('  ·  '))
  }
  $('more').hidden=filtered.length<=limit
}
async function load(file){
  $('error').textContent=''
  $('demo').disabled=$('upload').disabled=true
  try{
    if(file?.size>5000000) throw Error('Ukuran file melebihi 5 MB.')
    const raw=file?await file.text():await fetch('contoh.csv').then(r=>r.text())
    const {comments,duplicates,rich}=analyze(raw)
    data=comments
    $('source').textContent=file?file.name:'Data simulasi · Event lari'
    const questions=data.filter(c=>c.question)
    const unknown=questions.filter(c=>c.status==='Tidak diketahui').length
    const pending=questions.filter(c=>c.status==='Belum dibalas').length
    $('metrics').replaceChildren()
    for(const [label,n] of [['Komentar',data.length],['Pertanyaan',questions.length],['Belum dibalas',unknown&&unknown===questions.length?'—':pending],['Status belum diketahui',unknown]]){
      const card=add($('metrics'),'article')
      add(card,'b',n)
      add(card,'span',label)
    }
    chart('mood','tone','sentiment','Semua sentimen')
    chart('topics','topic','topic','Semua topik')
    $('info').textContent='Status balasan hanya untuk pertanyaan. '+(rich?'Berdasarkan urutan pesan. '+duplicates+' duplikat diabaikan. ':'Gunakan kolom replied untuk menandai balasan. ')+'Sentimen dan topik diperkirakan dari kata kunci event lari.'
    $('reply').selectedIndex=0
    $('search').value=''
    limit=30
    render()
    $('intro').hidden=true
    $('result').hidden=false
  } catch(e){$('error').textContent=e.message}
  finally{$('demo').disabled=$('upload').disabled=false;$('file').value=''}
}
$('demo').onclick=()=>load()
$('upload').onclick=()=>$('file').click()
$('file').onchange=e=>e.target.files.length&&load(e.target.files[0])
$('reset').onclick=()=>location.reload()
for(const id of ['search','tone','topic','reply']) $(id).oninput=()=>{limit=30;render()}
$('more').onclick=()=>{limit+=30;render()}
$('save').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([csv(filtered)],{type:'text/csv;charset=utf-8'}))
  a.download='socio-hasil.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
