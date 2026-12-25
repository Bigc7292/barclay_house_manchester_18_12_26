import {createRoot} from 'react-dom/client';
import {IndependentShellPrototype} from '../src/components/IndependentShellPrototype';
const root=createRoot(document.getElementById('root')!);
if(location.hostname!=='127.0.0.1'&&location.hostname!=='localhost')root.render(<div>Private loopback preview only.</div>);
else void fetch('/private-input',{cache:'no-store',credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('Private input unavailable');return r.json()}).then(input=>root.render(<IndependentShellPrototype input={input}/>)).catch(e=>root.render(<div>HOLD: {String(e)}</div>));
