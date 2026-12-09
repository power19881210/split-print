const {app,BrowserWindow,ipcMain,dialog,shell,Menu}=require('electron');
const path=require('path'), fs=require('fs'), os=require('os'), {execFile}=require('child_process');

function tmp(ext){ return path.join(os.tmpdir(), `splitprint-${Date.now()}-${Math.floor(Math.random()*1e5)}.${ext}`); }

function runPS(script, timeout){
  return new Promise((ok,no)=>{
    const enc=Buffer.from(script,'utf16le').toString('base64');
    execFile('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-EncodedCommand',enc],
      {timeout:timeout||180000, windowsHide:true, encoding:'utf8', maxBuffer:10*1024*1024},(err,stdout,stderr)=>{ if(err) no(new Error((stderr||err.message||'').toString().trim())); else ok(stdout); });
  });
}
function q(s){ return "'"+s.replace(/'/g,"''")+"'"; }

async function officeToPdf(src, ext, out){
  let ps;
  if(['doc','docx','rtf','odt'].includes(ext)){
    ps=`$ErrorActionPreference='Stop'; $w=New-Object -ComObject Word.Application; $w.Visible=$false; $w.DisplayAlerts=0
try{ $d=$w.Documents.Open(${q(src)},$false,$true,$false); $d.ExportAsFixedFormat(${q(out)},17); $d.Close(0) } finally { $w.Quit() }`;
  }else if(['xls','xlsx','xlsm','csv','ods'].includes(ext)){
    ps=`$ErrorActionPreference='Stop'; $x=New-Object -ComObject Excel.Application; $x.Visible=$false; $x.DisplayAlerts=$false
try{ $b=$x.Workbooks.Open(${q(src)},0,$true); $b.ExportAsFixedFormat(0,${q(out)}); $b.Close($false) } finally { $x.Quit() }`;
  }else{
    ps=`$ErrorActionPreference='Stop'; $p=New-Object -ComObject PowerPoint.Application
try{ $s=$p.Presentations.Open(${q(src)},-1,0,0); $s.SaveAs(${q(out)},32); $s.Close() } finally { $p.Quit() }`;
  }
  if(process.platform==='win32'){ try{ await runPS(ps); if(fs.existsSync(out)) return; }catch(e){ console.warn('Office COM failed',e.message); } }
  // 備案：LibreOffice
  const cands=['C:\\Program Files\\LibreOffice\\program\\soffice.exe','C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe',
    '/Applications/LibreOffice.app/Contents/MacOS/soffice','/usr/bin/soffice','/usr/local/bin/soffice'];
  const so=cands.find(f=>fs.existsSync(f));
  if(so){
    await new Promise((ok,no)=>execFile(so,['--headless','--convert-to','pdf','--outdir',path.dirname(out),src],{timeout:180000,windowsHide:true},e=>e?no(e):ok()));
    const lo=path.join(path.dirname(out), path.basename(src).replace(/\.[^.]+$/,'.pdf'));
    if(fs.existsSync(lo)){ fs.renameSync(lo,out); return; }
  }
  throw new Error(process.platform==='win32'
    ? '找不到可用的 Microsoft Office（或 LibreOffice）來轉檔。請在 Office 裡先「另存新檔 → PDF」再選 PDF 檔。'
    : 'Mac 版需要安裝免費的 LibreOffice 才能直接開 Office 檔；或請在 Office 裡先「另存新檔 → PDF」再選 PDF 檔。');
}

ipcMain.handle('convertOffice', async (e, bytes, ext)=>{
  const src=tmp(ext), out=tmp('pdf');
  fs.writeFileSync(src, Buffer.from(bytes));
  try{ await officeToPdf(src, ext, out); return fs.readFileSync(out); }
  finally{ for(const f of [src,out]) try{ fs.unlinkSync(f); }catch(_){} }
});
ipcMain.handle('getPrinters', async ()=>{
  if(process.platform!=='win32') throw new Error('這個功能只有 Windows 版有，請改用「邊界測試頁」。');
  const ps=`[Console]::OutputEncoding=[Text.Encoding]::UTF8
Add-Type -AssemblyName System.Drawing
$def=(New-Object System.Drawing.Printing.PrinterSettings).PrinterName
$r=@()
foreach($n in [System.Drawing.Printing.PrinterSettings]::InstalledPrinters){
  try{ $s=New-Object System.Drawing.Printing.PrinterSettings; $s.PrinterName=$n; $g=$s.DefaultPageSettings; $a=$g.PrintableArea; $z=$g.PaperSize; $bounds=$g.Bounds
    $r+=[pscustomobject]@{name=$n;isDefault=($n -eq $def);paper=$z.PaperName;kind=[int]$z.Kind;pw=$bounds.Width;ph=$bounds.Height;ax=$a.X;ay=$a.Y;aw=$a.Width;ah=$a.Height} }catch{}
}
ConvertTo-Json -InputObject @($r) -Compress`;
  const out=await runPS(ps,60000);
  const j=JSON.parse(out.trim().replace(/^﻿/,'')||'[]');
  return Array.isArray(j)?j:[j];
});
ipcMain.handle('savePdf', async (e, bytes, name)=>{
  const win=BrowserWindow.fromWebContents(e.sender);
  const r=await dialog.showSaveDialog(win,{title:'儲存分割好的 PDF', defaultPath:path.join(app.getPath('desktop'),name), filters:[{name:'PDF',extensions:['pdf']}]});
  if(r.canceled||!r.filePath) return null;
  fs.writeFileSync(r.filePath, Buffer.from(bytes)); return r.filePath;
});
ipcMain.handle('saveProject', async (e, bytes, name)=>{
  const win=BrowserWindow.fromWebContents(e.sender);
  const filename=path.basename(name);
  const result=await dialog.showSaveDialog(win,{title:'儲存可編輯專案',
    defaultPath:path.join(app.getPath('documents'),filename),filters:[{name:'分割列印專案',extensions:['splitprint']}]});
  if(result.canceled||!result.filePath) return null;
  const filepath=result.filePath.toLowerCase().endsWith('.splitprint')?result.filePath:result.filePath+'.splitprint';
  await fs.promises.writeFile(filepath,Buffer.from(bytes));
  return filepath;
});
ipcMain.handle('printPdf', async (e, bytes, name)=>{
  const f=path.join(os.tmpdir(), name.replace(/[\\/:*?"<>|]/g,'_'));
  fs.writeFileSync(f, Buffer.from(bytes));
  const err=await shell.openPath(f);
  if(err){ const w=new BrowserWindow({width:1000,height:800,title:name,webPreferences:{plugins:true}}); w.setMenu(null); w.loadFile(f); }
  return true;
});

app.whenReady().then(()=>{
  if(process.platform!=='darwin') Menu.setApplicationMenu(null);   // Mac 保留系統選單（⌘Q、拷貝貼上）
  const win=new BrowserWindow({width:1280,height:860,show:false,minWidth:420,minHeight:500,title:'分割列印小幫手',
    icon:path.join(__dirname,'icon.png'),backgroundColor:'#f4f6f8',
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,nodeIntegration:false}});
  win.webContents.setWindowOpenHandler(({url})=>{ if(/^https?:/.test(url)) shell.openExternal(url); return {action:'deny'}; });
  win.webContents.on('will-navigate',(ev,url)=>{ if(!url.startsWith('file:')) ev.preventDefault(); });
  win.once('ready-to-show',()=>{ win.maximize(); win.show(); });
  win.loadFile(path.join(__dirname,'index.html'));
});
app.on('window-all-closed',()=>app.quit());
