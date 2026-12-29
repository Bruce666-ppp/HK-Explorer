import {copyFileSync,readFileSync} from 'node:fs'
if(!readFileSync('dist/index.html','utf8').includes('/HK-Explorer/assets/'))throw Error('Wrong Pages base')
copyFileSync('dist/index.html','dist/404.html')
