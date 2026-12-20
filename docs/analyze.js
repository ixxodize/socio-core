import {pendingReplies} from './queue.js'

function parse(s, sep) {
  const rows = []
  let row=[], value='', quoted=false, closed=false
  for(let i=0;i<=s.length;i++){
    const c=s[i] ?? '\n'
    if(quoted){
      if(c!=='"') value+=c
      else if(s[i+1]==='"'){ value+='"'; i++ }
      else { quoted=false; closed=true }
    } else if(c===sep || c==='\n'||c==='\r'){
      row.push(value.trim()); value=''; closed=false
      if(c!==sep){
        if(row.some(Boolean)) rows.push(row)
        row=[]
      }
    } else if(c==='"' && !value && !closed) quoted=true
    else if(closed || c==='"') throw Error('Tanda kutip CSV tidak valid.')
    else value+=c
  }
  if(quoted) throw Error('Tanda kutip CSV belum ditutup.')
  return rows
}

const topics = [
 ['Pendaftaran',/daftar|registrasi|slot|tiket|kuota/],
 ['Pembayaran',/bayar|refund|transfer|harga|biaya|mahal/],
 ['Pengambilan kit',/race ?pack|jersey|bib\b|ambil|ukuran/],
 ['Lokasi & jadwal',/rute|lokasi|jadwal|parkir|jam\b|tanggal|kapan|start\b/],
 ['Layanan',/admin|balas|respon|respons|cs\b/]
]
function classify(text){
  const t=text.toLowerCase()
  const question=/\?|\b(kapan|apa(kah)?|gimana|bagaimana|kenapa|mengapa|berapa|mana|kok|bolehkah|bisa kah|dimana)\b/.test(t)
  const topic=topics.find(([,pattern])=>pattern.test(t))?.[0] ?? 'Lainnya'
  const norm=t.replace(/\b(tidak|ga|gak|nggak|kurang) (bagus|ramah|puas|jelas|suka|bisa|berhasil)\b/g,'kecewa')
    .replace(/\b(tidak|ga|gak|nggak) (buruk|mahal|kecewa)\b/g,'bagus')
  const pos=/\b(makasih|terima kasih|thanks|bagus|mantap|keren|ramah|puas|suka|lancar|seru|cepat)\b|😍|❤️/.test(norm)
  const neg=/\b(kecewa|buruk|error|gagal|parah|lambat|lama banget|mahal|ribet|susah|lemot|belum masuk|belum dibalas)\b|😡/.test(norm)
  return {question,topic,sentiment:pos&&neg?'Campuran':pos?'Positif':neg?'Negatif':'Netral'}
}

export function analyze(raw){
  const s=raw.replace(/^\uFEFF/,'').trim()
  const sep=s.split(/[\r\n]/,1)[0].match(/[,;\t]/)?.[0] ?? ','
  const [head,...rows]=parse(s,sep)
  if(!rows.length || rows.length>20000) throw Error('Gunakan 1–20.000 baris data di bawah header.')
  const keys=head.map(h=>h.toLowerCase())
  if(new Set(keys).size!==keys.length) throw Error('Nama kolom harus unik.')
  const col=keys.findIndex(h=>['text','comment','comments','komentar','message','pesan','comment_text','comment text'].includes(h))
  if(col<0) throw Error('Tambahkan kolom komentar atau text. Lihat contoh CSV.')
  const rich=['thread','id','role','at'].every(k=>keys.includes(k))
  const seen=new Map(), events=[], comments=[]
  let duplicates=0
  for(const [i,row] of rows.entries()){
    const fail=()=>{throw Error('Periksa data ke-'+(i+1)+'. Cek jumlah kolom, teks, ID, role dan waktu.')}
    if(row.length!==keys.length) fail()
    const {thread,id,role,at,replied}=Object.fromEntries(keys.map((k,j)=>[k,row[j]]))
    const text=row[col]
    if(!text || (role!==undefined && !['team','customer'].includes(role))) fail()
    const time=Number(at)
    if(rich){
      if(!thread||!id||!/^\d+$/.test(at)||!Number.isSafeInteger(time)) fail()
      const key=JSON.stringify([thread,id])
      if(seen.has(key)){
        if(seen.get(key)!==JSON.stringify(row)) throw Error('ID bertentangan pada data ke-'+(i+1))
        duplicates++;continue
      }
      seen.set(key,JSON.stringify(row))
      events.push({thread,id,role,at:time})
    }
    if(role==='team') continue
    const flag=replied?.toLowerCase()
    const status=['true','yes','ya','1'].includes(flag)?'Dibalas':['false','no','tidak','0'].includes(flag)?'Belum dibalas':'Tidak diketahui'
    comments.push({text,thread,time,status,...classify(text)})
  }
  if(!comments.length) throw Error('Tidak ada komentar audiens.')
  if(rich){
    const pending=new Map(pendingReplies(events).map(x=>[x.thread,x.since]))
    for(const c of comments) c.status=c.time>=pending.get(c.thread)?'Belum dibalas':'Dibalas'
  }
  return {comments,duplicates,rich}
}

export function csv(rows){
  const quote=x=>'"'+String(x).replace(/^(?=\s*[=+@-])/,"'").replaceAll('"','""')+'"'
  return '\uFEFF'+[['komentar','sentimen','topik','pertanyaan','status'],...rows.map(c=>[c.text,c.sentiment,c.topic,c.question?'Ya':'Tidak',c.status])].map(row=>row.map(quote).join(',')).join('\r\n')
}
