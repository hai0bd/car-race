var o=a;function e(){var t=["HBSdt","web-mobile","gHoyY","JYhru","HmaNv","oWhkv","QnimY","914hBLwvU","exports","actualPlat","cos_main","WNpPA","YQIoe","open","EEVlz","ener","unload","934SEwqYp","../platfor","25ZbTfZq","fault","XTDzp","default","1297856PBMswB","2035XkVhHt","Dtvat","XgFlB","gNUbI","Finished","build-fini","shed","EMlAf","RZqtP","hUFzW","aqlQV","super-html","Panel","6CFOBGT","error","7846704PfKCOH","App","Start","171500AVqrGg","removeList","rNJFB","7002863RDbZNm","build-star","messages","KoDXy","version","OOzRo","defineProp","EUKFv","ndKsb","fSoih",".setting","platform","m/cocos/co","RHnDf","web-deskto","__esModule","IPZvT","Builder","wcUVp","form","5464704egrflw","__importDe","pMSRQ","funOnBuild","7967619lKIeEY","load","rGnYd","VHxsP","erty"];return(e=function(){return t})()}for(var t=a,r=e();;)try{if(940256==-parseInt(t(218))*(parseInt(t(154))/2)+parseInt(t(202))/3+parseInt(t(160))/4*(parseInt(t(156))/5)+-parseInt(t(174))/6*(-parseInt(t(182))/7)+parseInt(t(176))/8+-parseInt(t(206))/9+-parseInt(t(179))/10*(parseInt(t(161))/11))break;r.push(r.shift())}catch(t){r.push(r.shift())}var n=this&&this[o(203)+o(157)]||function(t){return t&&t.__esModule?t:{default:t}};Object[o(188)+o(210)](exports,o(197),{value:!0});let i=n(require(o(155)+o(194)+o(221)));class s{constructor(){var r=o,n={BFKPd:function(t,r){return t!==r},hUFzW:r(181),HmaNv:"beVYW",RZqtP:r(172)+r(192)};this[r(184)]={"open-panel"(){var t=r;n.BFKPd(n[t(170)],n[t(215)])?Editor[t(173)][t(150)](n[t(169)]):d()}}}[o(207)](){var t=o,r={ndKsb:"build-start",wcUVp:t(166)+t(167)};Editor[t(199)].on(r[t(190)],this[t(205)+t(178)]),Editor[t(199)].on(r[t(200)],this[t(205)+t(165)])}[o(153)](){var t=o,r={KoDXy:t(183)+"t",EUKFv:"build-fini"+t(167)};Editor[t(199)][t(180)+t(152)](r[t(185)],this["funOnBuild"+t(178)]),Editor[t(199)][t(180)+t(152)](r[t(189)],this[t(205)+t(165)])}[o(205)+o(178)](t,r){({YQIoe:function(t){return t()}})[o(149)](r)}[o(205)+o(165)](t,r){var n=o,e={IPZvT:n(183)+"t",VHxsP:function(t,r){return t===r},aqlQV:n(148),OOzRo:function(t,r){return t!==r},XTDzp:n(212),pMSRQ:n(196)+"p",QnimY:n(163),oWhkv:function(t){return t()},EMlAf:n(191),HBSdt:n(162),gNUbI:n(208),EEVlz:n(195),JYhru:function(t){return t()}};if(e[n(187)](t[n(220)+n(201)],e[n(158)])&&t[n(193)]!==e[n(204)]){if(n(213)!==e[n(217)])return void e[n(216)](r);f[n(175)](g),h()}try{e[n(168)]===e[n(211)]?(e[n(199)].on(e[n(198)],this[n(205)+n(178)]),f[n(199)].on(n(166)+n(167),this[n(205)+n(165)])):new i[n(159)](Editor[n(177)][n(186)],t.dest,()=>{var t=n;e[t(209)](e[t(171)],e[t(171)])?r():r[t(173)][t(150)](t(172)+t(192))})}catch(t){e[n(209)](e[n(164)],e[n(151)])?r():(Editor[n(175)](t),e[n(214)](r))}}}function a(t,r){var n=e();return(a=function(t,r){return n[t-=148]})(t,r)}module[o(219)]=new s;
// --- TinyPNG Wrapper Start ---
const _instance = module.exports;
if (_instance && typeof _instance.funOnBuildFinished === 'function') {
    const _orig_funOnBuildFinished = _instance.funOnBuildFinished;
    _instance.funOnBuildFinished = function(options, cb) {
        const path = require('path');
        const fs = require('fs');
        let compressPromise = Promise.resolve();
        try {
            const tinify = require('tinify');
            const projectPath = Editor.Project && Editor.Project.path ? Editor.Project.path : (Editor.projectPath || Editor.Project.path);
            const keyPath = path.join(projectPath, 'tinypng-key.txt');
            if (fs.existsSync(keyPath)) {
                const key = fs.readFileSync(keyPath, 'utf8').trim();
                if (key) {
                    tinify.key = key;
                    console.log('[TinyPNG] API Key found. Searching for PNGs...');
                    const dest = options.dest || (options.paths && options.paths.dir);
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
                            compressPromise = Promise.all(promises).then(() => {
                                console.log(`[TinyPNG] Finished compressing! Reduced from ${(originalBytes/1024).toFixed(2)} KB to ${(compressedBytes/1024).toFixed(2)} KB.`);
                            });
                        }
                    }
                }
            }
        } catch (e) {
            console.warn('[TinyPNG] Exception:', e);
        }
        
        compressPromise.then(() => {
            _orig_funOnBuildFinished.call(this, options, cb);
        });
    };
}
// --- TinyPNG Wrapper End ---