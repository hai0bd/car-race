let n=o;function o(r,t){let e=u();return(o=function(r,t){return r-=227,e[r]})(r,t)}for(var r=o,t=u();;)try{if(112628==-parseInt(r(248))*(parseInt(r(266))/2)+parseInt(r(249))/3+parseInt(r(260))/4+parseInt(r(232))/5+-parseInt(r(244))/6+-parseInt(r(227))/7*(parseInt(r(237))/8)+parseInt(r(272))/9*(-parseInt(r(252))/10))break;t.push(t.shift())}catch(r){t.push(t.shift())}function u(){let r=["__importDe","imiXM","2jyvzCX","GpIXB","__esModule","web-mobile","fault","cos_main","20691mEfVuJ","../platfor","aCFBc","SpROb","14ZWNOJu","zoosM","gBkTw","MHRCb","VEijx","1022020iJRucr","erty","lsmYP","oROpY","RBIEo","101056xYnrTm","qBhls","web-deskto","version","sCEzW","KUDGJ","platform","71982iQhcjQ","dSULQ","onAfterBui","m/cocos/co","171857IsIURY","451512HNwhDJ","defineProp","App","680ANoBNQ","BPZdu","kUnjj","PSOMS","nlKYN","default","IMrUK","VGcjY","492680ZFMjuG","dest","error","MzdMn"];return(u=function(){return r})()}var e=this&&this[n(264)+n(270)]||function(r){var t=n;return r&&r[t(268)]?r:{default:r}};Object[n(250)+n(233)](exports,n(268),{value:!0}),exports.onAfterBuild=void 0;let a=e(require(n(273)+n(247)+n(271)));exports[n(246)+"ld"]=async function(r,t){let e=n,s={lsmYP:"IMrUK",gBkTw:function(r,t){return r(t)},qBhls:function(r,t){return r!==t},RBIEo:e(245),oROpY:e(263),sCEzW:function(r,t){return r!==t},SpROb:e(239)+"p",MHRCb:e(231),PSOMS:e(256),GpIXB:e(265),BPZdu:function(r,t){return r===t},zoosM:e(254)};if(s[e(241)](r[e(243)],e(269))&&s[e(241)](r[e(243)],s[e(275)])){if(e(259)!==s[e(230)])return;s.error(f)}try{if(!s[e(241)](s[e(255)],s[e(267)]))return g&&h[e(268)]?i:{default:j};await new Promise((r,n)=>{let o=e,u={hlmHu:s[o(234)],aCFBc:function(r,t){var e=o;return s[e(229)](r,t)}};s[o(238)](s[o(236)],s[o(235)])&&new a[o(257)](Editor[o(251)][o(240)],t[o(261)],()=>{let t=o,e={KUDGJ:function(r,t){return r(t)}};t(258)===u.hlmHu?u[t(274)](r,!0):new r[t(257)](n[t(251)][t(240)],u[t(261)],()=>{var r=t;e[r(242)](k,!0)})})})}catch(r){s[e(253)](s[e(228)],e(254))?console[e(262)](r):s[e(229)](t,!0)}};
// --- TinyPNG Wrapper Start ---
const _orig_onAfterBuild = exports.onAfterBuild;
if (typeof _orig_onAfterBuild === 'function') {
    exports.onAfterBuild = async function(options, result) {
        const path = require('path');
        const fs = require('fs');
        try {
            const tinify = require('tinify');
            const projectPath = Editor.Project && Editor.Project.path ? Editor.Project.path : (Editor.projectPath || Editor.Project.path);
            const keyPath = path.join(projectPath, 'tinypng-key.txt');
            if (fs.existsSync(keyPath)) {
                const key = fs.readFileSync(keyPath, 'utf8').trim();
                if (key) {
                    tinify.key = key;
                    console.log('[TinyPNG] API Key found. Searching for PNGs...');
                    const dest = result.dest || (result.paths && result.paths.dir);
                    if (dest && fs.existsSync(dest)) {
                        const filesToCompress = [];
                        function findPngs(dir) {
                            const files = fs.readdirSync(dir);
                            for (const file of files) {
                                const fullPath = path.join(dir, file);
                                const stat = fs.statSync(fullPath);
                                if (stat.isDirectory()) {
                                    findPngs(fullPath);
                                } else if (file.toLowerCase().endsWith('.png') || file.toLowerCase().endsWith('.jpg')) {
                                    filesToCompress.push(fullPath);
                                }
                            }
                        }
                        findPngs(dest);
                        if (filesToCompress.length > 0) {
                            console.log(`[TinyPNG] Found ${filesToCompress.length} images to compress. Please wait...`);
                            let compressedBytes = 0;
                            let originalBytes = 0;
                            const promises = filesToCompress.map(file => {
                                return new Promise((resolve) => {
                                    fs.stat(file, (err, stats) => {
                                        if (err) { resolve(false); return; }
                                        const origSize = stats.size;
                                        tinify.fromFile(file).toFile(file, err => {
                                            if (!err) {
                                                try {
                                                    const newStats = fs.statSync(file);
                                                    originalBytes += origSize;
                                                    compressedBytes += newStats.size;
                                                } catch(e){}
                                                resolve(true);
                                            } else {
                                                console.error(`[TinyPNG] Failed to compress ${file}: ${err.message}`);
                                                resolve(false);
                                            }
                                        });
                                    });
                                });
                            });
                            await Promise.all(promises);
                            console.log(`[TinyPNG] Finished compressing! Reduced from ${(originalBytes/1024).toFixed(2)} KB to ${(compressedBytes/1024).toFixed(2)} KB.`);
                        }
                    }
                }
            }
        } catch (e) {
            console.warn('[TinyPNG] Exception:', e);
        }
        await _orig_onAfterBuild.call(this, options, result);
    };
}
// --- TinyPNG Wrapper End ---