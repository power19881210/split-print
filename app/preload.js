const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('desktopBridge',{
  platform:process.platform,
  convertOffice:(bytes,ext)=>ipcRenderer.invoke('convertOffice',bytes,ext),
  getPrinters:()=>ipcRenderer.invoke('getPrinters'),
  savePdf:(bytes,name)=>ipcRenderer.invoke('savePdf',bytes,name),
  saveProject:(bytes,name)=>ipcRenderer.invoke('saveProject',bytes,name),
  printPdf:(bytes,name)=>ipcRenderer.invoke('printPdf',bytes,name)
});
