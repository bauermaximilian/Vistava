// SPDX-License-Identifier: GPL-3.0-or-later

import { SourceSegmented, SourceSegmentedContentRetriever } from "../Dependencies/vistava.js/src/Shared/SourceSegmented.js";
import { Assert } from "../Dependencies/vistava.js/src/Shared/Assert.js";
import { RateLimiter } from "../Dependencies/vistava.js/src/Shared/RateLimiter.js";
import { ArgumentError } from "../Dependencies/vistava.js/src/Errors/ArgumentError.js";

/**
 * @typedef {import("../Dependencies/vistava.js/src/Shared/Source.js")
 * .SourceConfiguration & AdditionalSourceFileSystemConfiguration
 * } SourceFileSystemConfiguration
 */

/**
 * @extends {SourceSegmented<SourceFileSystemConfiguration, TileValueInitializer>}
 */
export default class SourceFileSystem extends SourceSegmented {
   /** 
    * @typedef {object} AdditionalSourceFileSystemConfiguration
    * @property {string} hostUrl
    */

   /**
    * @typedef {import("../Dependencies/vistava.js/src/Components/TileGrid/Shared/TileValue.js")
    * .TileValueInitializer} TileValueInitializer
    */

   /**
    * @typedef {import("../Dependencies/vistava.js/src/Shared/Source.js")
    * .SourceHostAppInfo} SourceHostAppInfo
    */

   /** @readonly @type {string} */
   #hostUrl;

   /**
    * @param {SourceFileSystemConfiguration} configuration 
    * @param {SourceHostAppInfo} hostAppInfo
    */   
   constructor(configuration, hostAppInfo) {
      super(configuration, hostAppInfo);

      Assert.stringNotEmptyOrWhitespacesOnly(configuration.hostUrl, "configuration.hostUrl");

      try {
         let hostUrl = new URL(configuration.hostUrl);
         hostUrl.search = "";
         hostUrl.hash = "";
         let pathSegments = hostUrl.pathname.split('/');
         if (pathSegments[pathSegments.length - 1].includes('.')) {
            pathSegments.pop();
         }
         hostUrl.pathname = pathSegments.join('/');
         
         this.#hostUrl = hostUrl.toString();
      } catch (error) {
         throw new ArgumentError("The specified configuration.hostUrl is invalid.");
      } 
   }

   /**
    * @override
    * @protected
    * @param {string} query 
    * @returns {SourceFileSystemContentRetriever}
    */
   createContentRetriever(query) {
      return new SourceFileSystemContentRetriever(this.#hostUrl, query);
   }
}

/**
 * @extends {SourceSegmentedContentRetriever<TileValueInitializer>}
 */
class SourceFileSystemContentRetriever extends SourceSegmentedContentRetriever {
   get pageLength() { return 25; }

   /** @readonly @type {RateLimiter} */
   #rateLimiter = new RateLimiter(25);
   /** @readonly @type {string} */
   #hostUrl;

   /**
    * @param {string} hostUrl 
    * @param {string} query
    */
   constructor(hostUrl, query) {
      super(query);

      this.#hostUrl = hostUrl;
      if (!this.#hostUrl.endsWith("/")) {
         this.#hostUrl += "/";
      }
   }

   /**
    * @override
    * @param {number} page 
    * @returns {Promise<TileValueInitializer[]>}
    */
   async getPageTilesAsync(page) {
      let path = encodeURIComponent(this.query ?? "");
      let start = page * this.pageLength;
      let url = `${this.#hostUrl}api/fileEntries/${path}?start=${start}&limit=${this.pageLength}`;

      let response = await this.#rateLimiter.executeThrottledAsync(
         async () => await fetch(url));
      
      if (!response.ok) {
         throw new Error(`The API request failed (code ${response.status}).`);
      } else {
         return await response.json();
      }
   }
}
