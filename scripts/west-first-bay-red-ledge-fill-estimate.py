"""Source-only analytic ledge indirect irradiance estimate. No mutation/render.
ACES inverse formula exactly follows installed three@r187 shader, exposure 1.
"""
import json,numpy as np
A=np.array([[.59719,.35458,.04823],[.076,.90834,.01566],[.02840,.13383,.83777]])
B=np.array([[1.60475,-.53108,-.07367],[-.10208,1.10813,-.00605],[-.00327,-.07276,1.07602]])
def srgb_linear(rgb):
 x=np.array(rgb,dtype=float)/255;return np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4)
def aces_inverse(rgb):
 y=np.linalg.solve(B,srgb_linear(rgb));a=1-.983729*y;b=.0245786-.432951*y;c=-.000090537-.238081*y;v=(-b+np.sqrt(b*b-4*a*c))/(2*a);return np.linalg.solve(A,v)*.6
current=[136,129,117];reference=[158,151,137];side_albedo=[206,197,178];base=aces_inverse(current);target=aces_inverse(reference);delta=target-base;albedo=srgb_linear(side_albedo);diffuse=albedo*.9765;fill=delta*np.pi/diffuse
report={'status':'ANALYTIC_ONLY_NOT_RENDERED','target':{'sourceMesh':29,'primitive':0,'triangles':[2,3],'material':16,'referenceFrontTriangles':[8,9],'noLowerPlinth':True},'sameTextureSource':21,'sourceUV0SampleMedians':{'side':side_albedo,'front':[206.5,197,178]},'sourceAOValues':{'side':[255,235,254,235,249,254],'front':[254,230,254,230,213,254]},'currentRGB':current,'referenceRGB':reference,'currentPreACES':base.tolist(),'referencePreACES':target.tolist(),'neededPreACESRadiance':delta.tolist(),'percentCurrentRadiance':100*sum(delta)/sum(base),'diffuseCap':.9765,'idealAdditionalIrradiance':fill.tolist(),'indicativeIrradianceAt95PercentWeatherAO':(fill/.95).tolist(),'suggestedBoundedTest':{'cloneOnly':True,'NightZero':True,'irradiance':[.39,.39,.36],'maximumChannel':.42,'emissive':False,'globalLights':False,'notes':'Noon-only local indirect diffuse approximation, not surveyed bounce; existing texture, patina, vertex AO and BRDF remain. Target two-triangle clone only, new actual pixel/source gate required. No staging or render performed.'}}
print(json.dumps(report,indent=2))
