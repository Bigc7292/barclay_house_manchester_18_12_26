import express from 'express';import fs from 'node:fs';import path from 'node:path';
import {createIndependentShellPlan} from '../src/data/independentShellPlan';
const [dist,neutral,geometry,receiptFile,portArg]=process.argv.slice(2);
if(![dist,neutral,geometry,receiptFile].every(p=>p&&path.isAbsolute(p)))throw Error('Absolute private paths required');
const port=Number(portArg??5491);if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid loopback port');
const neutralRaw=fs.readFileSync(neutral,'utf8'),supplementRaw=fs.readFileSync(geometry,'utf8'),receipt=JSON.parse(fs.readFileSync(receiptFile,'utf8'));
const r=await createIndependentShellPlan(neutralRaw,receipt,supplementRaw);if(!r.ok)throw Error('Private shell input HOLD: '+r.issues.join('; '));
const app=express();app.disable('x-powered-by');app.use((req,res,next)=>{if(!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host??'')){res.sendStatus(403);return}res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');next()});app.get('/private-input',(_req,res)=>res.json({neutralRaw,supplementRaw,receipt}));app.use(express.static(dist,{index:'index.html',dotfiles:'deny',fallthrough:false}));app.listen(port,'127.0.0.1',()=>console.log('Private verified shell preview listening on loopback '+port));
