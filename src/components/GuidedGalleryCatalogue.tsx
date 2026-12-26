import {useState} from 'react';
import {ArrowLeft,ArrowRight,Compass,DoorOpen,Footprints,Layers,LayoutGrid,MapPin,X} from 'lucide-react';
import {GALLERY_CATEGORIES,GALLERY_LAYOUT_COUNT,GALLERY_LIVE_MODELS,galleryLayouts,type GalleryLiveModel,type GalleryCategoryId} from '../data/guidedGalleryCatalogue';
import type {InteriorViewpointDef} from '../data/interiorSpaces';
import {useInteriorPlanDialog} from '../utils/interiorPlanDialog';

const OWNER_REVIEW_URL='https://barclayhousemanchester181226-git-own26-colin-loaders-projects.vercel.app/';
function OwnerReviewLink(){
  if(typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('ownerReview')==='0')return null;
  return <section className="gallery-published" aria-label="Protected owner review">
    <div className="gallery-section-heading"><h3>Owner review</h3></div>
    <p><a href={OWNER_REVIEW_URL} target="_blank" rel="noopener noreferrer" style={{color:'inherit',textDecoration:'underline'}}>Open apartment review catalogue <span aria-hidden="true">↗</span></a></p>
    <p className="gallery-disclaimer">Sign-in required. Drafts may have limited interactions or unfinished furnishings; they are not final published apartments.</p>
  </section>;
}

interface Props {
  onClose:()=>void;
  onOpenDirectory:()=>void;
  onView:(vp:InteriorViewpointDef)=>void;
  onPlan:(model:GalleryLiveModel)=>void;
}
export function GuidedGalleryCatalogue({onClose,onOpenDirectory,onView,onPlan}:Props) {
  const ref=useInteriorPlanDialog(onClose);
  const [category,setCategory]=useState<GalleryCategoryId>('bronze');
  const [selected,setSelected]=useState<GalleryLiveModel|null>(null);
  const [pending,setPending]=useState<ReturnType<typeof galleryLayouts>[number]|null>(null);
  const layouts=galleryLayouts(category);
  const back=()=>{setSelected(null);setPending(null);};
  return <dialog ref={ref} className="gallery-catalogue" role="dialog" aria-modal="true" aria-label="Apartment gallery">
    <div className="gallery-catalogue-inner">
      <header className="gallery-catalogue-top">
        <span><Layers size={18} aria-hidden="true"/> Apartment gallery</span>
        <button type="button" data-plan-dialog-close onClick={onClose} aria-label="Close apartment gallery"><X size={18} aria-hidden="true"/> Close</button>
      </header>
      <div className="gallery-catalogue-content">
        {selected||pending?<button type="button" className="gallery-back" onClick={back}><ArrowLeft size={16} aria-hidden="true"/> Back to apartments</button>:null}
        {selected?<div className="gallery-detail">
          <div className="gallery-detail-title">
            <div><p className="gallery-eyebrow">Apartment detail / plan to tour</p><h2>{selected.unit.label}</h2><p>{selected.unit.occupancy} · {selected.unit.areaSqm.toFixed(1)} m²</p></div>
            <span className="gallery-chip">Existing project model</span>
          </div>
          <div className="gallery-detail-grid">
            <section className="gallery-detail-main">
              <div className="gallery-detail-actions">
                <button type="button" onClick={()=>onPlan(selected)}><LayoutGrid size={19} aria-hidden="true"/> 2D plan</button>
                <button type="button" onClick={()=>onView(selected.overview)}><Compass size={19} aria-hidden="true"/> 3D / Orbit</button>
                {selected.walk&&<button type="button" className="gallery-primary" onClick={()=>onView(selected.walk!)}><Footprints size={19} aria-hidden="true"/> Walk through</button>}
              </div>
              <h3>Explore the real project model</h3>
              <p>{selected.unit.summary}</p>
              <p className="gallery-disclaimer">Existing published model and plan only. Plan measurements and illustrative furnishings are not independently surveyed; check approved sources and current availability separately.</p>
            </section>
            <section className="gallery-room-list" aria-label="Choose a viewing point"><h3>Choose a room</h3>
              {selected.unit.viewpoints.map(v=><button type="button" key={v.id} onClick={()=>onView(v)}><span>{v.cameraMode==='orbit'?<Compass size={16}/>:<MapPin size={16}/>} {v.shortLabel}</span><ArrowRight size={15} aria-hidden="true"/></button>)}
            </section>
          </div>
        </div>:pending?<div className="gallery-detail"><p className="gallery-eyebrow">{pending.category} / supplied layout</p><h2>{pending.label}</h2><p className="gallery-chip">{pending.status}</p>
          <section className="gallery-detail-main"><h3>Layout awaiting publication</h3><p>A verified model and public plan have not been published for this catalogue entry. No model, exact area, floor assignment, photographs or current rental availability are implied.</p><button type="button" onClick={back}>Browse published project models</button></section>
        </div>:<>
          <div className="gallery-detail-title"><div><p className="gallery-eyebrow">Barclay House / Explore layouts</p><h2>Find your space.</h2><p>Browse by apartment category or explore an existing project model.</p></div><span className="gallery-chip">{GALLERY_LAYOUT_COUNT} supplied layouts</span></div>
          <section aria-label="Existing project models" className="gallery-published">
            <div className="gallery-section-heading"><h3>Explore existing models</h3><button type="button" onClick={onOpenDirectory}>Floor directory &amp; shortlist <ArrowRight size={14}/></button></div>
            <div className="gallery-live-grid">
              {GALLERY_LIVE_MODELS.map(model=><article key={model.unit.id} className="gallery-card"><div className="gallery-card-title"><DoorOpen size={18} aria-hidden="true"/><h4>{model.unit.label}</h4></div><p>{model.unit.occupancy} · {model.unit.areaSqm.toFixed(1)} m²</p><button type="button" onClick={()=>setSelected(model)}>View layout <ArrowRight size={15}/></button></article>)}
            </div>
          </section>
          <OwnerReviewLink/>
          <div className="gallery-catalogue-grid">
            <aside aria-label="Filter apartment categories"><h3>Filter layouts</h3>
              {GALLERY_CATEGORIES.map(c=><button key={c.id} type="button" aria-pressed={category===c.id} onClick={()=>setCategory(c.id)}><span>{c.label}</span><span>{c.count}</span></button>)}
              <p className="gallery-disclaimer">Layout counts, not current listings.</p>
            </aside>
            <section aria-label="Supplied layout catalogue"><div className="gallery-section-heading"><h3>{GALLERY_CATEGORIES.find(c=>c.id===category)?.label}</h3><span>{layouts.length} layouts</span></div>
              <div className="gallery-layout-grid">{layouts.map(layout=><article key={layout.id} className="gallery-card gallery-pending-card"><span className="gallery-layout-icon" aria-hidden="true"><LayoutGrid size={25}/></span><h4>{layout.label}</h4><p>{layout.status}</p><button type="button" onClick={()=>setPending(layout)}>View layout <ArrowRight size={15}/></button></article>)}</div>
              <p className="gallery-disclaimer">Plan pack category slots are separate from the published models above. No surveyed dimensions or private plan imagery are included here.</p>
            </section>
          </div>
        </>}
      </div>
    </div>
  </dialog>;
}
