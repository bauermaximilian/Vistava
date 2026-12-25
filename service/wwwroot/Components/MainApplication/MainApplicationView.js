// SPDX-License-Identifier: GPL-3.0-or-later

import { ViewBase } from "../../Dependencies/vistava.js/src/Components/Shared/ViewBase.js";
import { MainApplicationHashRouter } from "./MainApplicationHashRouter.js";
import { VistavaPresenter } from "../../Dependencies/vistava.js/src/Components/Vistava/VistavaPresenter.js";
import { VistavaView } from "../../Dependencies/vistava.js/src/Components/Vistava/VistavaView.js";
import { ImplementationError } from "../../Dependencies/vistava.js/src/Errors/ImplementationError.js";
import { TileGridLayoutType } from "../../Dependencies/vistava.js/src/Components/TileGrid/Shared/TileGridLayoutType.js";
import { VistavaLayoutTypes } from "../../Dependencies/vistava.js/src/Components/Vistava/VistavaLayoutTypes.js";
import { BrowserUtils, BU, cu } from "../../Dependencies/vistava.js/src/Utils/BrowserUtils.js";
import { VU } from "../../Dependencies/vistava.js/src/Utils/VectorUtils.js";
import { GuiIconView } from "../../Dependencies/vistava.js/src/Components/GuiIcon/GuiIconView.js";
import { GuiIconPresenter } from "../../Dependencies/vistava.js/src/Components/GuiIcon/GuiIconPresenter.js";
import { AU } from "../../Dependencies/vistava.js/src/Utils/ArrayUtils.js";
import QrCreator from "../../Dependencies/qr-creator/qr-creator.js";
import { SourceProvider } from "../Shared/SourceProvider.js";
import { ContextMenuEntryPresenter } from "../../Dependencies/vistava.js/src/Components/ContextMenu/ContextMenuEntryPresenter.js";
import { ContextMenuEntryModel } from "../../Dependencies/vistava.js/src/Components/ContextMenu/ContextMenuEntryModel.js";
import { RU } from "../../Dependencies/vistava.js/src/Utils/RectangleUtils.js";
import { GamepadInputManagerSettings } from "../../Dependencies/vistava.js/src/Components/Shared/UserInput/Gamepad/GamepadInputManagerSettings.js";
import { InvalidOperationError } from "../../Dependencies/vistava.js/src/Errors/InvalidOperationError.js";
import { KeyboardInputManagerSettings } from "../../Dependencies/vistava.js/src/Components/Shared/UserInput/KeyboardInputManagerSettings.js";
import { ContextMenu } from "../../Dependencies/vistava.js/src/Components/ContextMenu/ContextMenu.js";
import SourceFileSystem from "../../Sources/SourceFileSystem.js";
import { Dialog } from "../../Dependencies/vistava.js/src/Components/Dialog/Dialog.js";
import { Version } from "../../Dependencies/vistava.js/src/Shared/Version.js";
import { ApplicationBridge } from "../Shared/ApplicationBridge.js";

const tagName = "main-application";
export class MainApplicationView extends ViewBase {
   static get tagName() { return tagName; }
  
   get showTitleBar() { return this.#showTitleBar; }
   set showTitleBar(value) { this.#showTitleBar = value; }

   get sourceProvider() {
      if (this.#sourceProvider === null) {
         throw new ImplementationError("The source provider was accessed before it was initialized.");
      }
      return this.#sourceProvider;
   }
   
   get appDataFolderUri() { return this.#appDataFolderUri; }
   set appDataFolderUri(value) { this.#appDataFolderUri = value; }

   /**
    * @template T
    * @typedef {import("../../Dependencies/vistava.js/src/Shared/Event.js").EventHandler<T>} EventHandler<T>
    */

   /**
    * @typedef {import("../../Dependencies/vistava.js/src/Components/Vistava/VistavaPresenter.js").
    * VistavaPresenterExtendStateUpdatedEventArgs} VistavaPresenterExtendStateUpdatedEventArgs
    */
   
   /**
    * @typedef {import("../../Dependencies/vistava.js/src/Components/Vistava/VistavaView.js").
    * VistavaQueryChangeRequestedEventArgs } VistavaQueryChangeRequestedEventArgs
    */
   
   /**
    * @typedef {import("../../Dependencies/vistava.js/src/Components/Vistava/VistavaView.js").
    * TileActionEventArgs } TileActionEventArgs
    */
   
   /** 
    * @typedef {import("../Shared/HashRouter.js").
    * HashRouterUpdatedEventArgs} HashRouterUpdatedEventArgs
    */

   /** @readonly */
   #iconOpacityDisabled = "0.025";
   /** @readonly */
   #iconOpacityDefault = "0.3";
   /** @readonly */
   #iconOpacityHover = "0.8";
   /** @readonly */
   #iconOpacityActivated = "0.6";
   /** @readonly */
   #localSourceIdentifier = "local";

   /** @type {SourceProvider?} */
   #sourceProvider = null;
   /** @readonly @type {MainApplicationHashRouter} */
   #hashRouter = new MainApplicationHashRouter();
   /** @readonly @type {ApplicationBridge} */
   #bridge = new ApplicationBridge();

   /** @type {boolean} */
   #showTitleBar = false;
   /** @type {boolean} */
   #sharingEnabled = false;
   /** @type {string?} */
   #appDataFolderUri = null;

   get #shareLinkFull() {
      return (this.#shareLinkBase === null || this.#shareLinkHash === null) ?
         null : (this.#shareLinkBase + this.#shareLinkHash);
   }

   /** @type {string} */
   #qrCodeContent = "";
   /** @type {string?} */
   #shareLinkBase = null;
   /** @type {string?} */
   #shareLinkHash = null;
   /** @type {boolean} */
   #isLoading = false;
   
   /** @type {any?} */
   #loadingAnimationIntervalHandle = null;

   /** @type {ContextMenuEntryPresenter[]} */
   #contextMenuEntries = [];

   /** @type {VistavaView?} */
   #vistavaView = null;
   /** @type {HTMLDivElement?} */
   #titleBar = null;
   /** @type {GuiIconView?} */
   #backButton = null;
   /** @type {GuiIconView?} */
   #forwardButton = null;
   /** @type {GuiIconView?} */
   #refreshButton = null;
   /** @type {GuiIconView?} */
   #homeButton = null;
   /** @type {GuiIconView?} */
   #hamburgerButton = null;
   /** @type {GuiIconView?} */
   #shareToggleButton = null;
   /** @type {GuiIconView?} */
   #shareLinkButton = null;
   /** @type {HTMLDivElement?} */
   #shareLinkPopupAnchor = null;
   /** @type {HTMLDivElement?} */
   #shareLinkPopup = null;
   /** @type {HTMLDivElement?} */
   #shareLinkPopupHint = null;
   /** @type {HTMLLabelElement?} */
   #shareLinkPopupHintText = null;
   /** @type {GuiIconView?} */
   #shareLinkPopupHintIcon = null;
   /** @type {HTMLLabelElement?} */
   #shareLinkPopupLinkText = null;
   /** @type {any?} */
   #shareLinkButtonAnimationHandle = null;
   /** @type {boolean} */
   #shareClickLocked = false;
   /** @type {GuiIconView?} */
   #logoDot = null;
   
   constructor() {
      super(true);

      this.#hashRouter.onUpdated.subscribe(this.#handleOnHashUpdated);
      this.#hashRouter.autoUpdateWindowHash = false;
      this.#hashRouter.disableHistoryChanges = true;
   }

   connectedCallback() {
      this.#loadingAnimationIntervalHandle = setInterval(this.#handleOnUpdateLoadingIndicator, 500);

      BrowserUtils.subscribeToFullscreenChange(this.#handleOnFullscreenChange);

      this.#contextMenuEntries = [
         new ContextMenuEntryPresenter(new ContextMenuEntryModel({ label: "Install Extension..." }),
            () => this.#tryOpenExtensionInstaller()),
         new ContextMenuEntryPresenter(new ContextMenuEntryModel({ label: "Open Settings Folder" }),
            () => {
               if (this.#appDataFolderUri != null && this.#appDataFolderUri.length > 0) {
                  this.#tryOpenUrlAsPopup(this.#appDataFolderUri);
               }
            }),
         new ContextMenuEntryPresenter(),
         new ContextMenuEntryPresenter(new ContextMenuEntryModel({ label: "Increase Interface Size" }),
            () => this.#bridge.changeZoomLevelAsync(0.5)),
         new ContextMenuEntryPresenter(new ContextMenuEntryModel({ label: "Decrease Interface Size" }),
            () => this.#bridge.changeZoomLevelAsync(-0.5)),
         new ContextMenuEntryPresenter(new ContextMenuEntryModel({ label: "Reset Interface Size" }),
            () => this.#bridge.setZoomLevelAsync(0)),
         new ContextMenuEntryPresenter(),
         new ContextMenuEntryPresenter(new ContextMenuEntryModel({ label: "Documentation" }),
            () => this.#tryOpenUrlAsPopup("https://vistava.net/docs.html")),
         new ContextMenuEntryPresenter(new ContextMenuEntryModel({ label: "Quickstart" }),
            () => this.#tryOpenUrlAsPopup("https://vistava.net/docs.html#/3-quickstart")),
         new ContextMenuEntryPresenter(new ContextMenuEntryModel({ label: "Check for Updates" }),
            () => this.#checkForVersionAsync()),
         new ContextMenuEntryPresenter(new ContextMenuEntryModel({ label: "About Vistava" }),
            () => Dialog.showInfoAsync(this.#getAboutMessage(), "About Vistava", ["OK"]))
      ];

      this.style.display = "flex";
      this.style.flexDirection = "column";
      this.style.height = "100%";

      this.#tryRenderTitleBar();
      this.#renderVistava();

      if (this.#vistavaView !== null) {
         this.#vistavaView.onTileActivate.subscribe(this.#handleOnTileActivate);
         this.#vistavaView.onTilePopup.subscribe(this.#handleOnTilePopup);
         this.#vistavaView.onQueryChangeRequested.subscribe(this.#handleOnQueryChangeRequested);
         this.#vistavaView.onBack.subscribe(this.#handleOnBack);
         this.sourceProvider.onSourceChanged.subscribe(this.#handleOnSourceUpdated);
      } else {
         throw new ImplementationError();
      }

      this.#hashRouter.attach();
   }

   disconnectedCallback() {
      BrowserUtils.unsubscribeFromFullscreenChange(this.#handleOnFullscreenChange);

      clearInterval(this.#loadingAnimationIntervalHandle);

      this.sourceProvider.onSourceChanged.unsubscribe(this.#handleOnSourceUpdated);

      this.#hashRouter.detach();
   }

   /**
    * @param {import("../../Dependencies/vistava.js/src/Shared/Source.js").SourceHostAppInfo} sourceHostAppInfo 
    * @param {(sourceProvider:SourceProvider)=>Promise<void>} [initializer]
    */
   async initializeSourcesAsync(sourceHostAppInfo, initializer) {
      if (this.#sourceProvider !== null) {
         throw new InvalidOperationError("The source provider is already initialized.");
      }

      this.#sourceProvider = new SourceProvider(this.#localSourceIdentifier, new SourceFileSystem({
         name: "Local file system"
      }, sourceHostAppInfo), sourceHostAppInfo);

      if (initializer != null) {
         await initializer(this.#sourceProvider);
      }
   }

   /**
    * @param {string?} query 
    */
   updateQuery(query) {
      this.#hashRouter.path = query ?? "";
      this.#hashRouter.index = 0;
      this.#vistavaView?.presenter?.updateState({ query: query ?? "", index: 0 });
      this.#hashRouter.updateWindowHash(false);
   }

   /**
    * @param {object} configurationObject 
    */
   importKeyboardConfiguration(configurationObject) {
      if (this.#vistavaView != null) {
         this.#vistavaView.inputManager.keyboard.settings =
            KeyboardInputManagerSettings.fromConfiguration(configurationObject);
      } else {
         throw new InvalidOperationError(
            "The view needs to be connected to the DOM to perform the requested operation.");
      }
   }

   /**
    * @param {object} configurationObject 
    */
   importGamepadConfiguration(configurationObject) {
      if (this.#vistavaView != null) {
         this.#vistavaView.inputManager.gamepad.settings =
            GamepadInputManagerSettings.fromConfiguration(configurationObject);
      } else {
         throw new InvalidOperationError(
            "The view needs to be connected to the DOM to perform the requested operation.");
      }
   }

   static initializeDocument() {
      document.documentElement.style.margin = document.body.style.margin = "0";
      document.documentElement.style.width = document.body.style.width = "100%";
      document.documentElement.style.height = document.body.style.height = "100%";
      document.body.style.backgroundColor = "#1e1e1e";
      document.body.style.transition = "background 0.5s ease-in-out";
   
      BrowserUtils.subscribeToFullscreenChange(() => {
         if (BrowserUtils.isFullscreen) {
            document.body.style.backgroundColor = "#010101";
         } else {
            document.body.style.backgroundColor = "#1e1e1e";
         }
      });
   }

   #getAboutMessage() {
      let version = this.#sourceProvider?.sourceHostAppInfo.hostAppVersion.toString(3) ?? "1.0.0";

      return `Vistava ${version}\n` + 
`Copyright (C) 2020-2026 Maximilian Bauer

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.`
   }

   #handleOnFullscreenChange = () => {
      if (BrowserUtils.isFullscreen) {
         if (this.#titleBar !== null) {
            this.#titleBar.style.display = "none";
         }
      } else {
         if (this.#titleBar !== null) {
            this.#titleBar.style.display = "flex";
         }
      }
   };

   #renderVistava() {
      this.#vistavaView = cu(this.#vistavaView, VistavaView, this.root, (e, s) => {
         s.flexGrow = "1";
         s.overflow = "hidden";
      }, e => {
         if (e.presenter == null) {
            let layoutTypes = VistavaLayoutTypes.default;
            e.presenter = new VistavaPresenter(
               query => this.sourceProvider.createCollectionRetriever(query),
               layoutTypes, VU.new(e.clientWidth, e.clientHeight), { query: "" });
            e.layoutTypes = layoutTypes;
            e.presenter.onFocusUpdated.subscribe(this.#handleOnFocusUpdated);
            e.presenter.onExtendStateUpdated.subscribe(this.#handleOnExtendStateUpdated);    
         }         
      });
   }

   #tryRenderTitleBar() {
      if (this.#showTitleBar) {
         this.#titleBar = cu(this.#titleBar, HTMLDivElement, this.root, (e, s) => {
            s.textAlign = "center";
            s.display = "flex";
            s.flexDirection = "row";
            s.alignItems = "center";
            s.paddingLeft = "calc(env(titlebar-area-x, 0px) + 8px)";
            s.paddingRight = "16px";
            s.backgroundColor = "#141414";
            s.color = "#b7b7b7ff";
            s.height = "36px";
            s.width = "calc(env(titlebar-area-width, 100%) - 24px)";
            
            cu(null, HTMLDivElement, e, (e, s) => {
               s.flexGrow = "1";
               s.height = "100%";
               s.setProperty("app-region", "drag");
            });

            cu(null, GuiIconView, e, (e, s) => {
               s.display = "block";
               s.position = "absolute";
               s.left = "calc(50% - 15px)";
               s.height = "30px";
               s.width = "30px";
               s.color = "#ddddddff";
               s.paddingTop = s.paddingBottom = "3px";
               e.presenter = new GuiIconPresenter({ icon: "logo-no-dot" });
            });

            this.#logoDot = cu(this.#logoDot, GuiIconView, e, (e, s) => {
               s.display = "block";
               s.position = "absolute";
               s.left = "calc(50% - 15px)";
               s.height = "30px";
               s.width = "30px";
               s.color = "#ddddddff";
               s.paddingTop = s.paddingBottom = "3px";
               s.transition = "opacity 0.5s ease-in-out";
               e.presenter = new GuiIconPresenter({ icon: "logo-only-dot" });
            });
         });

         this.#refreshButton = cu(this.#refreshButton, GuiIconView, this.#titleBar,
            e => this.#initializeToolbarIcon(e, "refresh", () => location.reload(), "Refresh"), 
            e => this.#updateToolbarIcon(e), null, true);
         this.#forwardButton = cu(this.#forwardButton, GuiIconView, this.#titleBar,
               e => this.#initializeToolbarIcon(e, "forward", () => history.forward(), "Forward"), 
               e => this.#updateToolbarIcon(e), null, true);
         this.#backButton = cu(this.#backButton, GuiIconView, this.#titleBar,
            e => this.#initializeToolbarIcon(e, "back", () => history.back(), "Back"), 
            e => this.#updateToolbarIcon(e), null, true);
         this.#homeButton = cu(this.#homeButton, GuiIconView, this.#titleBar,
            e => this.#initializeToolbarIcon(e, "home", () => location.hash = "#local:", "Home"), 
            e => this.#updateToolbarIcon(e), null, true);
         
         this.#shareLinkButton = cu(this.#shareLinkButton, GuiIconView, this.#titleBar, (e, s) => {
            this.#initializeToolbarIcon(e, "link", this.#handleOnShareLinkClick);
            e.addEventListener("mouseenter", () => {
               if (this.#shareLinkPopup !== null && this.#sharingEnabled) {
                  this.#shareLinkPopup.style.opacity = "1";
                  this.#shareLinkPopup.style.visibility = "visible";
               }
            });
            e.addEventListener("mouseleave", () => {
               if (this.#shareLinkPopup !== null) {
                  this.#shareLinkPopup.style.opacity = "0";
                  this.#shareLinkPopup.style.visibility = "collapsed";
               }
            });
         }, (e, s) => {
            if (e.presenter === null) { return; }
            this.#getSetElementAttribute(e, "data-disabled", !this.#sharingEnabled);
            this.#updateToolbarIcon(e);
         });

         this.#shareLinkPopupAnchor = cu(this.#shareLinkPopupAnchor, HTMLDivElement, this.#titleBar, (e, s) => {
            s.position = "relative";
            s.width = s.height = "0";
            s.alignSelf = "end";
         });
         
         this.#shareToggleButton = cu(this.#shareToggleButton, GuiIconView, this.#titleBar, e =>
            this.#initializeToolbarIcon(e, "share-network-disabled", this.#handleOnShareClick,
               "Toggle local network sharing"),
            (e, s) => {
               if (e.presenter === null) { return; }
               this.#updateToolbarIcon(e);
               e.presenter.model.icon = this.#getSetElementAttribute(e, "data-activated") ?
                  "share-network" : "share-network-disabled";
            });         
         
         this.#hamburgerButton = cu(this.#hamburgerButton, GuiIconView, this.#titleBar, (e, s) => {
            this.#initializeToolbarIcon(e, "hamburger", () => {
               if (!ContextMenu.wasJustClosed) {
                  let buttonBounds = e.getBoundingClientRect();
                  let barBounds = this.#titleBar?.getBoundingClientRect() ?? buttonBounds;
                  ContextMenu.preferAlignmentLeft = true;
                  ContextMenu.open(this.#contextMenuEntries,
                     RU.new(buttonBounds.x, barBounds.y, buttonBounds.width, barBounds.height));
               }
            }, "Additional options");
            this.#updateToolbarIcon(e);
         }, e => this.#updateToolbarIcon(e));

         this.#shareLinkPopup = cu(this.#shareLinkPopup, HTMLDivElement, this.#shareLinkPopupAnchor, (e, s) => {
            s.display = "flex";
            s.flexDirection = "column";
            s.right = "0px";
            s.top = "5px";
            s.position = "absolute";
            s.backgroundColor = "white";
            s.zIndex = "2";
            s.visibility = "collapsed";
            s.transition = "opacity 0.2s ease-out";
            s.borderRadius = "3px";
            s.opacity = "0";
            s.padding = "5px";
         }, (e, s) => {
            if (this.#shareLinkFull !== null && this.#qrCodeContent !== this.#shareLinkFull) {
               for (let child of e.children) {
                  if (child instanceof HTMLCanvasElement) {
                     child.remove();
                  }
               }
               QrCreator.render({
                  text: this.#shareLinkFull,
                  radius: 0,
                  ecLevel: "H",
                  size: "250"
               }, e);
               if (e.firstChild instanceof HTMLCanvasElement) {
                  e.firstChild.style.width = "100%";
                  e.firstChild.style.height = "";
               }
            }
         });

         this.#shareLinkPopupLinkText = cu(this.#shareLinkPopupLinkText, HTMLLabelElement, this.#shareLinkPopup, (e, s) => {
            s.fontFamily = `-apple-system, "Segoe UI", Roboto, sans-serif`;
            s.fontSize = "14px";
            s.padding = "9px 3px 0px 3px";
            s.color = "black";
            s.fontWeight = "600";
            s.order = "1";
         }, (e, s) => {
            e.innerText = this.#shareLinkBase ?? "";
         });
         this.#shareLinkPopupHint = cu(this.#shareLinkPopupHint, HTMLDivElement, this.#shareLinkPopup, (e, s) => {
            s.order = "2";
            this.#shareLinkPopupHintText = cu(this.#shareLinkPopupHintText, HTMLLabelElement, e, (e, s) => {
               s.fontFamily = `-apple-system, "Segoe UI", Roboto, sans-serif`;
               s.fontSize = "10px";
               s.color = "black";
               s.opacity = "50%";
               s.padding = "3px 3px 4px";
               s.fontStyle = "italic";
               e.innerText = "click to copy link to clipboard";
            });
            this.#shareLinkPopupHintIcon = cu(this.#shareLinkPopupHintIcon, GuiIconView, e, (e, s) => {
               s.width = s.height = "10px";
               s.display = "inline-block";
               s.transition = "opacity 0.2s ease-in-out";
               s.opacity = "0";
               e.presenter = new GuiIconPresenter({ icon: "check", isInteractive: false });
            });
         });
      }
   }

   /**
    * @param {HTMLElement} element 
    * @param {("data-toggle" | "data-activated" | "data-disabled" )} attribute 
    * @param {boolean} [shouldHaveAttribute]
    * @returns {boolean}
    */
   #getSetElementAttribute(element, attribute, shouldHaveAttribute) {
      if (typeof (shouldHaveAttribute) === "boolean") {
         BU.setHasAttribute(element, attribute, shouldHaveAttribute);
      }
      let hasAttribute = BU.hasAttribute(element, attribute);
      return hasAttribute;
   }

   /**
    * @param {GuiIconView} icon 
    * @param {string} iconName 
    * @param {()=>void} onClick
    * @param {string} [tooltip]
    */
   #initializeToolbarIcon(icon, iconName, onClick, tooltip) {
      icon.style.width = icon.style.height = "22px";
      icon.style.marginRight = "4px";
      icon.style.transition = "opacity 0.2s ease-out";
      icon.style.opacity = this.#iconOpacityDefault;
      icon.presenter = new GuiIconPresenter({ icon: iconName, isInteractive: true });
            
      icon.addEventListener("mouseenter", () => {
         this.#getSetElementAttribute(icon, "data-toggle", true);
         this.#tryRenderTitleBar();
      });
      icon.addEventListener("mouseleave", () => {
         this.#getSetElementAttribute(icon, "data-toggle", false);
         this.#tryRenderTitleBar();
      });
      icon.addEventListener("click", () => {
         if (!this.#getSetElementAttribute(icon, "data-disabled")) {
            onClick();
         }
      });

      if (tooltip != null) {
         icon.title = tooltip;
      }
   }

   /**
    * @param {string} url 
    */
   #tryOpenUrlAsPopup(url) {
      this.#bridge.openUrlAsPopupAsync(url);
   }

   #tryOpenExtensionInstaller() {
      this.#bridge.triggerExtensionImportAsync();
   }

   /**
    * @param {GuiIconView} icon 
    */
   #updateToolbarIcon(icon) {
      if (icon.presenter === null) {
         return;
      }

      if (this.#getSetElementAttribute(icon, "data-disabled")) {
         icon.style.opacity = this.#iconOpacityDisabled;
         icon.presenter.model.isInteractive = false;
      } else {
         icon.presenter.model.isInteractive = true;
         if (this.#getSetElementAttribute(icon, "data-toggle")) {
            icon.style.opacity = this.#iconOpacityHover;
         } else if (this.#getSetElementAttribute(icon, "data-activated")) {
            icon.style.opacity = this.#iconOpacityActivated;
         } else {
            icon.style.opacity = this.#iconOpacityDefault;
         }
      }
   }

   async #checkForVersionAsync() {
      /** @type {Version?} */
      let newestVersion;
      try {
         let response = await fetch("https://vistava.net/version.json");
         let versionString = await response.json();
         newestVersion = Version.fromString(versionString);
      } catch (error) {
         console.warn(`Couldn't retrieve version information from remote. ${error}`);
         newestVersion = null;
      }

      let currentVersion = this.#sourceProvider?.sourceHostAppInfo.hostAppVersion ?? null;
      
      let comparisonResultMessage = "";
      let offerOpenWebsite = true;

      if (newestVersion === null || currentVersion === null) {
         comparisonResultMessage = "The version information couldn't be retrieved.";         
      } else if (newestVersion.isNewer(currentVersion)) {
         comparisonResultMessage = "A newer version of Vistava is available.";
      } else {
         comparisonResultMessage = "You have the most recent version of Vistava.";
         offerOpenWebsite = false;
      }

      if (offerOpenWebsite) {
         if ((await Dialog.showInfoAsync(`${comparisonResultMessage}\n` +
            "Do you want to open the website to download the most recent version of Vistava?",
            "Version check", ["Yes", "No"])).buttonIndex === 0) {
            this.#tryOpenUrlAsPopup("https://vistava.net/index.html#download");
         }
      } else {
         await Dialog.showInfoAsync(`${comparisonResultMessage}`, "Version check", ["OK"]);
      }
   }

   /** @type {EventHandler<import("../Shared/SourceProvider.js").SourceChangedEventArgs>} */
   #handleOnSourceUpdated = (args) => {
      if (this.#hashRouter.source !== this.sourceProvider.currentSourceIdentifier) {
         this.#hashRouter.source = this.sourceProvider.currentSourceIdentifier;
         this.#hashRouter.path = args.initialQuery ?? "";
         this.#hashRouter.detailViewVisible = false;
         this.#hashRouter.index = 0;
      }
      
      if (this.#vistavaView == null) {
         return;
      }
      
      this.#vistavaView.presenter?.reset();

      this.#hashRouter.updateWindowHash(false);

      this.#vistavaView.presenter?.updateState({
         index: this.#hashRouter.index ?? 0,
         view: this.#hashRouter.detailViewVisible ?
            TileGridLayoutType.gallery.identifier : TileGridLayoutType.thumbnails.identifier,
         query: this.#hashRouter.path
      });
   };

   #handleOnShareClick = async () => {
      if (!this.#shareClickLocked) {
         this.#shareClickLocked = true;

         try {
            let response = await fetch(`api/options/listenAnyIp/${!this.#sharingEnabled}`, { method: "POST" });
            /** @type {{isPublic:boolean, url:string}[]} */
            let endpoints = await response.json();
            let endpoint = AU.findFirstOrNull(endpoints, endpoint => endpoint.isPublic) ??
               AU.firstOrNull(endpoints);
            let url = endpoint?.url;

            if (this.#shareToggleButton != null && url != null) {
               this.#sharingEnabled = !this.#sharingEnabled;
               this.#getSetElementAttribute(this.#shareToggleButton, "data-activated", this.#sharingEnabled);
               this.#shareLinkBase = url;
            } else {
               this.#sharingEnabled = false;
            }

         } finally {
            this.#shareClickLocked = false;
            this.#tryRenderTitleBar();
         }
      }
   };

   #handleOnShareLinkClick = async () => {
      const type = "text/plain";
      const clipboardItemData = {
         [type]: this.#shareLinkFull ?? "",
      };
      const clipboardItem = new ClipboardItem(clipboardItemData);
      await navigator.clipboard.write([clipboardItem]);
      
      this.#shareLinkButton?.presenter?.model.apply({ icon: "link-ok" });
      this.#shareLinkPopupHintIcon?.style.setProperty("opacity", "1");

      if (this.#shareLinkButtonAnimationHandle != null) {
         clearTimeout(this.#shareLinkButtonAnimationHandle);
      }
      this.#shareLinkButtonAnimationHandle =
         setTimeout(() => {
            this.#shareLinkButton?.presenter?.model.apply({ icon: "link" });
            this.#shareLinkPopupHintIcon?.style.setProperty("opacity", "0");
            this.#shareLinkButtonAnimationHandle = null;
         }, 2000);
   };

   /** @type {EventHandler<TileActionEventArgs>} */
   #handleOnTileActivate = (args) => {
      let model = args.tile.presenter?.model;
      if (model == null) { return; }

      let targetQuerySource = model?.getDataAsString("querySourceTarget", false) ?? null;
      let targetQuery = model?.getDataAsString("queryTarget", true) ?? null;

      if (targetQuerySource !== null && this.sourceProvider.currentSourceIdentifier !== targetQuerySource) {
         this.sourceProvider.changeSource(targetQuerySource, targetQuery ?? "");
      } else if (targetQuery !== null) {
         this.#hashRouter.index = model.index;
         this.#hashRouter.updateWindowHash(true);
         this.updateQuery(targetQuery);
      } else {
         this.#hashRouter.index = model.index;
         this.#hashRouter.updateWindowHash(true);

         this.#vistavaView?.presenter?.updateState({ view: TileGridLayoutType.gallery.identifier });

         this.#hashRouter.detailViewVisible = true;
         this.#hashRouter.updateWindowHash(false);
      }
   };

   /** @type {EventHandler<TileActionEventArgs>} */
   #handleOnTilePopup = (args) => {
      let sourceUrl = args.tile.presenter?.model.getData("sourceUrl") ?? null;
      if (sourceUrl !== "") {
         this.#tryOpenUrlAsPopup(sourceUrl);
      }
   };

   /** @type {EventHandler<VistavaQueryChangeRequestedEventArgs>} */
   #handleOnQueryChangeRequested = (args) => {
      if (args.query !== this.#vistavaView?.presenter?.state.query) {
         this.#hashRouter.index = 0;
         this.#hashRouter.updateWindowHash(true);
         this.updateQuery(args.query);
      }
   };

   #handleOnBack = () => {
      history.back();
   };

   /**
    * @param {HashRouterUpdatedEventArgs} args 
    */
   #handleOnHashUpdated = (args) => {
      this.#shareLinkHash = this.#hashRouter.hashPathAndSourceOnly;

      if (!args.externalOrigin || this.#vistavaView?.presenter == null) {
         return;
      }
      
      let focussedTileIndex = this.#vistavaView.presenter.focussedTileIndex;
      if (focussedTileIndex !== null && focussedTileIndex !== this.#hashRouter.index &&
         this.#vistavaView.presenter.state.view === TileGridLayoutType.gallery.identifier &&
         !this.#hashRouter.detailViewVisible) {
         this.#hashRouter.index = focussedTileIndex;
         this.#hashRouter.updateWindowHash(true);
      }

      if (args.sourceUpdated) {
         if (this.sourceProvider.hasSource(this.#hashRouter.source)) {
            this.sourceProvider.changeSource(this.#hashRouter.source);
         } else if (this.#hashRouter.source.trim().length === 0) {
            this.#hashRouter.source = this.#localSourceIdentifier;
            this.#hashRouter.updateWindowHash(true);
         } else {
            console.warn(`No source with the identifier '${this.#hashRouter.source}' exists.`);
         }
      }
      this.#vistavaView.presenter.updateState({
         index: this.#hashRouter.index ?? 0,
         view: this.#hashRouter.detailViewVisible ?
            TileGridLayoutType.gallery.identifier : TileGridLayoutType.thumbnails.identifier,
         query: this.#hashRouter.path
      });
   };

   #handleOnFocusUpdated = () => {
      let focussedTileIndex = this.#vistavaView?.presenter?.focussedTileIndex ?? null;
      if (focussedTileIndex != null && focussedTileIndex !== this.#hashRouter.index) {
         this.#hashRouter.index = focussedTileIndex;
         this.#hashRouter.updateWindowHash(true);
      }
   };

   /**
    * @param {VistavaPresenterExtendStateUpdatedEventArgs} args 
    */
   #handleOnExtendStateUpdated = (args) => {     
      this.#isLoading = args.isExtending;
   };

   #handleOnUpdateLoadingIndicator = () => {
      if (this.#logoDot != null && this.#vistavaView != null) {
         const opacityOff = "0";
         const opacityOn = "1";
         if (this.#logoDot.style.opacity !== opacityOff && this.#isLoading) {
            this.#logoDot.style.opacity = opacityOff;
         } else {
            this.#logoDot.style.opacity = opacityOn;
         }
      }
   };
}
