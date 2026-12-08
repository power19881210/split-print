// Mac：沒有 Apple 開發者憑證時，做「臨時簽章」(ad-hoc)，Apple 晶片才能執行
const {execSync}=require('child_process'), path=require('path');
exports.default=async function(ctx){
  if(ctx.electronPlatformName!=='darwin') return;
  const app=path.join(ctx.appOutDir, ctx.packager.appInfo.productFilename+'.app');
  execSync(`codesign --force --deep --sign - "${app}"`,{stdio:'inherit'});
};
