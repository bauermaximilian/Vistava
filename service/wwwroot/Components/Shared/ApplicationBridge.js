// SPDX-License-Identifier: GPL-3.0-or-later

export class ApplicationBridge {
   get isAvailable() { return this.#bridge !== null; }

   /**
    * @typedef {object} VistavaBridge
    * @property {(urlString:string)=>Promise<boolean>} openUrl
    * @property {()=>Promise<void>} triggerExtensionImport
    * @property {()=>Promise<number>} getZoomLevel
    * @property {(zoomLevel:number)=>Promise<number>} setZoomLevel
    */

   /** @type {VistavaBridge?} */
   get #bridge() {
      if ("vistavaBridge" in window && typeof (window.vistavaBridge) === "object" &&
         window.vistavaBridge != null) {
         //@ts-ignore
         return window.vistavaBridge;
      } else {
         return null;
      }
   }
   
   /**
    * @param {string} url 
    * @param {boolean} [newTabAsFallback=true]
    * @returns {Promise<boolean>}
    */
   async openUrlAsPopupAsync(url, newTabAsFallback = true) {
      let bridge = this.#bridge;
      if (bridge !== null) {
         return await bridge.openUrl(url);
      } else if (newTabAsFallback) {
         let newWindow = window.open(url, '_blank');
         if (newWindow != null) {
            newWindow.focus();
            return true;
         } else {
            return false;
         }
      } else {
         return false;
      }
   }

   /**
    * @returns {Promise<boolean>}
    */
   async triggerExtensionImportAsync() {
      let bridge = this.#bridge;
      if (bridge !== null) {
         await bridge.triggerExtensionImport();
         return true;
      } else {
         return false;
      }
   }

   /**
    * @returns {Promise<number?>}
    */
   async getZoomLevelAsync() {
      let bridge = this.#bridge;
      if (bridge !== null) {
         return await bridge.getZoomLevel();
      } else {
         return null;
      }
   }

   /**
    * @param {number} zoomLevel 
    * @returns {Promise<number?>}
    */
   async setZoomLevelAsync(zoomLevel) {
      let bridge = this.#bridge;
      if (bridge !== null) {
         return await bridge.setZoomLevel(zoomLevel);
      } else {
         return null;
      }
   }

   /**
    * @param {number} [zoomLevelDelta=0.5]
    * @returns {Promise<number?>}
    */
   async changeZoomLevelAsync(zoomLevelDelta = 0.5) {
      let bridge = this.#bridge;
      if (bridge !== null) {
         let currentZoomLevel = await bridge.getZoomLevel();
         await bridge.setZoomLevel(currentZoomLevel + zoomLevelDelta);
         return await bridge.getZoomLevel();
      } else {
         return null;
      }
   }
}