// SPDX-License-Identifier: GPL-3.0-or-later

import { SourceSegmented, SourceSegmentedContentRetriever } from "../Dependencies/vistava.js/src/Shared/SourceSegmented.js";
import { RateLimiter } from "../Dependencies/vistava.js/src/Shared/RateLimiter.js";
import { ArgumentError } from "../Dependencies/vistava.js/src/Errors/ArgumentError.js";

/**
 * @extends {SourceSegmented<SourceConfiguration, TileValueInitializer>}
 */
export default class SourceFileSystem extends SourceSegmented {
   /**
    * @typedef {import("../Dependencies/vistava.js/src/Components/TileGrid/Shared/TileValue.js")
    * .TileValueInitializer} TileValueInitializer
    */

   /**
    * @typedef {import("../Dependencies/vistava.js/src/Shared/Source.js")
    * .SourceHostAppInfo} SourceHostAppInfo
    */

   /**
    * @typedef {import("../Dependencies/vistava.js/src/Shared/Source.js").SourceConfiguration
    * } SourceConfiguration
    */

   /** @readonly @type {string} */
   #hostApiUrl;

   /**
    * @param {SourceConfiguration} configuration 
    * @param {SourceHostAppInfo} hostAppInfo
    */   
   constructor(configuration, hostAppInfo) {
      super(configuration, hostAppInfo);

      if (hostAppInfo.hostAppApiUrl == null) {
         throw new ArgumentError("The host did not specifc a valid hostAppApiUrl.");
      }

      this.#hostApiUrl = hostAppInfo.hostAppApiUrl;
   }

   /**
    * @override
    * @protected
    * @param {string} query 
    * @returns {SourceFileSystemContentRetriever}
    */
   createContentRetriever(query) {
      return new SourceFileSystemContentRetriever(this.#hostApiUrl, query);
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
   #hostApiUrl;

   /**
    * @param {string} hostApiUrl 
    * @param {string} query
    */
   constructor(hostApiUrl, query) {
      super(query);

      this.#hostApiUrl = hostApiUrl;
      if (!this.#hostApiUrl.endsWith("/")) {
         this.#hostApiUrl += "/";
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
      let url = `${this.#hostApiUrl}fileEntries/${path}?start=${start}&limit=${this.pageLength}`;

      let response = await this.#rateLimiter.executeThrottledAsync(
         async () => await fetch(url));
      
      if (!response.ok) {
         throw new Error(`The API request failed (code ${response.status}).`);
      } else {
         return await response.json();
      }
   }
}
