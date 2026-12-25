import {Building2, Compass, EyeOff, Info, Share2} from 'lucide-react';
import type {Ref} from 'react';
import type {TimeOfDayKey} from '../data/barclayGeo';
import {TIME_OF_DAY_PRESETS} from '../data/barclayGeo';
import type {Mode} from '../utils/viewModes';
import type {GalleryDestination} from '../utils/guidedGallery';

const DESTINATIONS:ReadonlyArray<{id:GalleryDestination; label:string}> = [
  {id:'building',label:'Building'}, {id:'area',label:'Area'}, {id:'apartments',label:'Apartments'},
];
export function GalleryNavigation({active,navigate,mobile=false}:{active:GalleryDestination;navigate:(v:GalleryDestination)=>void;mobile?:boolean}) {
  return <nav aria-label={mobile?'Mobile property navigation':'Property navigation'} className={mobile?'gallery-nav gallery-mobile-nav':'gallery-nav gallery-desktop-nav'}>
    {DESTINATIONS.map(({id,label})=><button type="button" key={id} aria-current={active===id?'page':undefined} onClick={()=>navigate(id)}>{label}</button>)}
  </nav>;
}
interface Props {
  active:GalleryDestination;
  navigate:(v:GalleryDestination)=>void;
  time:TimeOfDayKey;
  onTime:(v:TimeOfDayKey)=>void;
  mode:Mode;
  onMode:(v:Mode)=>void;
  onShare:()=>void;
  shareCopied:boolean;
  onHide?:()=>void;
  hideRef?:Ref<HTMLButtonElement>;
  hideLabel:string;
  onSources:()=>void;
  infoOpen:boolean;
  custom:boolean;
  onCustom:()=>void;
}
export function GuidedGalleryHeader(p:Props) {
  return <header className="gallery-header" aria-label="Barclay House experience">
    <div className="gallery-brand">
      <span className="gallery-mark" aria-hidden="true"><Building2 size={17}/></span>
      <div><h1>Barclay House</h1><p>Manchester / Whitworth Street West</p></div>
    </div>
    <GalleryNavigation active={p.active} navigate={p.navigate}/>
    <div className="gallery-top-tools">
      <label className="gallery-select" title="Time of day lighting">
        <Compass size={15} aria-hidden="true"/>
        <select aria-label="Time of day lighting" value={p.time} onChange={e=>p.onTime(e.target.value as TimeOfDayKey)}>
          {(Object.keys(TIME_OF_DAY_PRESETS) as TimeOfDayKey[]).map(key=><option key={key} value={key}>{TIME_OF_DAY_PRESETS[key].label}</option>)}
        </select>
      </label>
      <details className="gallery-options">
        <summary aria-label="More view settings">More views</summary>
        <div className="gallery-options-panel">
          {p.active==='area'&&<button type="button" aria-pressed={p.custom} onClick={p.onCustom}>{p.custom?'Show Google original':'Show project model'}</button>}
          <label>Viewing mode<select aria-label="Viewing mode" value={p.mode} onChange={e=>p.onMode(e.target.value as Mode)}><option value="explore">Explore</option><option value="professional">Professional</option><option value="presentation">Presentation</option></select></label>
          <button type="button" aria-pressed={p.infoOpen} onClick={p.onSources}><Info size={15} aria-hidden="true"/>Sources and floor plan</button>
        </div>
      </details>
      <button type="button" onClick={p.onShare} className="gallery-icon-button" aria-label={p.shareCopied?'Link copied':'Share current view'} title="Copy link to this view"><Share2 size={17} aria-hidden="true"/><span>{p.shareCopied?'Copied':'Share'}</span></button>
      {p.onHide&&<button type="button" ref={p.hideRef} onClick={p.onHide} className="gallery-icon-button" aria-label={p.hideLabel} aria-keyshortcuts="H" title={p.hideLabel}><EyeOff size={17} aria-hidden="true"/><span>Hide controls</span></button>}
    </div>
  </header>;
}
