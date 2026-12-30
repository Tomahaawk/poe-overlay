import { contextBridge, ipcRenderer } from 'electron';
import type { Api } from '../shared.ts';

const api: Api = {
  overlayReady: () => ipcRenderer.send('overlay-ready'),
  onOverlay: (listener) => void ipcRenderer.on('overlay', (_event, state) => listener(state)),
  setHeight: (height) => ipcRenderer.send('height', height),
  resize: (size) => ipcRenderer.send('resize', size),
  saveSize: () => ipcRenderer.send('save-size'),
  toggleTip: (id) => ipcRenderer.send('toggle-tip', id),
  setPhase: (phase) => ipcRenderer.send('set-phase', phase),
  clearLate: () => ipcRenderer.send('clear-late'),
  openSettings: () => ipcRenderer.send('open-settings'),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  applySettings: (form) => ipcRenderer.invoke('apply-settings', form),
  browse: (kind) => ipcRenderer.invoke('browse', kind),
  resetProgress: () => ipcRenderer.invoke('reset-progress'),
  closeSettings: () => ipcRenderer.send('close-settings'),
  quit: () => ipcRenderer.send('quit'),
};

contextBridge.exposeInMainWorld('api', api);
