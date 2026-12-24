const { contextBridge } = require('electron');

// Expose minimal read-only runtime info without granting Node access to the renderer
contextBridge.exposeInMainWorld('gatelightDesktop', {
  isElectron: true,
  platform: process.platform,
});
