import json, tempfile, unittest, struct, copy, zlib
from pathlib import Path
from inspect_glb import inspect,digest,image_size
from validate_realism import validate,CHECKS,ENGINES,SCORE_KEYS,REGISTRY
from create_receipt_template import template

def glb_bytes():
    png=b'\x89PNG\r\n\x1a\n'+b'\x00'*8+struct.pack('>II',32,16)
    j=dict(asset={'version':'2.0'},scene=0,scenes=[{'nodes':[0,1]}],nodes=[{'mesh':0},{'mesh':0}],meshes=[
      {'primitives':[{'attributes':{'POSITION':0},'material':0}]}],accessors=[{'count':3}],
      materials=[dict(name='Synthetic',pbrMetallicRoughness=dict(baseColorTexture={'index':0},
         metallicRoughnessTexture={'index':0}),normalTexture={'index':0})],
      textures=[{'source':0}],images=[{'bufferView':0}],bufferViews=[{'buffer':0,'byteLength':len(png)}])
    jb=json.dumps(j).encode();jb+=b' '*(-len(jb)%4);b=png+b'\x00'*(-len(png)%4)
    body=struct.pack('<II',len(jb),0x4e4f534a)+jb+struct.pack('<II',len(b),0x004e4942)+b
    return b'glTF'+struct.pack('<II',2,12+len(body))+body

class Gate(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.root=Path(self.temp.name)
        self.glb=self.root/'synthetic.glb';self.glb.write_bytes(glb_bytes())
        proof=self.root/'test-evidence.txt';proof.write_bytes(b'Synthetic unit test only, not a real review')
        self.p=dict(path=proof.name,sha256=digest(proof.read_bytes()))
        def chunk(t,b):return struct.pack('>I',len(b))+t+b+struct.pack('>I',zlib.crc32(t+b))
        png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',1280,720,8,2,0,0,0))+chunk(b'IDAT',zlib.compress((b'\x00'*(1280*3+1))*720))+chunk(b'IEND',b'')
        image=self.root/'test.png';image.write_bytes(png)
        self.image=dict(path=image.name,sha256=digest(png))
        report=self.root/'validator.json';report.write_text(json.dumps({'issues':{'numErrors':0}}));self.report=dict(path=report.name,sha256=digest(report.read_bytes()))
        self.o=inspect(self.glb);self.r=self.fixture()
    def tearDown(self):self.temp.cleanup()
    def fixture(self):
        p=self.p;r=template(self.glb)
        r.update(layoutId='synthetic-layout',revision='synthetic-v1',parentDigest='a'*64,representationBasis='Synthetic',
          sourcePhotoRedistributed=False,sourceRightsLedger=p,author='test author',assetFitLedger=p,gltfValidation=self.report,gltfErrors=0)
        r['budgets'].update(targetDevice='test',baselineRevision='test',**{k:100000 for k in REGISTRY['budgetPolicy']['required']})
        m=r['materials'][0]
        m.update(status='final-candidate',preset='textile',scaleBasis='illustrative',scaleMethod='synthetic UV',
          uvEvidence=p,licenseStatus='cleared',license='CC0',sourceId='synthetic',attribution='test',redistributionAllowed=True,
          commercialUseAllowed=True,rightsEvidence=p)
        for a in m['maps'].values():a.update(sourceId='test map',license='CC0',redistributionAllowed=True,commercialUseAllowed=True,sourceEvidence=p)
        m['maps']['normal']['normalSpace']='tangent'
        r['assets']=[dict(ownerId='synthetic',status='final-candidate',sourceType='authored',sourceId='test',license='CC0',
          redistributionAllowed=True,commercialUseAllowed=True,geometryEvidence=p,softBody=True,baked=True,liveSolver=False,
          clothMethod='synthetic test',clothEvidence=p)]
        v=r['review'];v.update(independentReviewer='test independent reviewer',criticalDefects=0,ownerDecision='yes',
          ownerApprovalScope='synthetic',ownerEvidence=p)
        for camera in v['requiredCameras']:
            for engine in ENGINES:v['captures'].append(dict(engine=engine,camera=camera,cameraHash='b'*64,raw=True,
                artifactSha256=self.o['artifactSha256'],rendererVersion='synthetic',colorTransform='test',exposure=0,
                whiteBalance='test',width=1280,height=720,lightState='test',image=self.image,baselineImage=self.image,
                baselineCameraHash='b'*64, baselineSettings=dict(rendererVersion='synthetic',colorTransform='test',exposure=0,
                whiteBalance='test',width=1280,height=720,lightState='test')))
        for k in CHECKS:v['checks'][k]=dict(status='pass',evidence=p)
        for k in v['performance']:v['performance'][k]=dict(nonRegressing=True,nativeControlsPass=True,firstMeaningfulFrameMs=1,
          worstFrameMs=1,interactionP95Ms=1,evidence=p)
        for k,w in SCORE_KEYS.items():v['scores'][k]=dict(points=w,reason='synthetic test',evidence=p)
        return r
    def check(self,r=None):return validate(self.r if r is None else r,self.glb,self.root)
    def test_observation_instances(self):
        self.assertEqual(self.o['drawTriangles'],2);self.assertEqual(self.o['primitiveInstances'],2)
        self.assertEqual(self.o['decodedRGBABytes'],2048);self.assertEqual(self.o['maxTextureDimension'],32)
    def test_complete_synthetic_packet(self):
        result=self.check();self.assertEqual(result['issues'],[],result['issues']);self.assertEqual(result['weightedPoints'],100)
        self.assertFalse(result['releaseAuthorized'])
    def test_template_never_passes(self):self.assertEqual(self.check(template(self.glb))['status'],'HOLD')
    def test_wrong_map_hash(self):
        self.r['materials'][0]['maps']['normal']['imageSha256']=['f'*64];self.assertEqual(self.check()['status'],'HOLD')
    def test_color_space(self):
        self.r['materials'][0]['maps']['normal']['colorSpace']='sRGB';self.assertEqual(self.check()['status'],'HOLD')
    def test_missing_material(self):
        self.r['materials']=[];self.assertEqual(self.check()['status'],'HOLD')
    def test_proxy_and_soft_body(self):
        self.r['assets'][0]['status']='proxy';self.r['assets'][0]['baked']=False;self.assertEqual(self.check()['status'],'HOLD')
    def test_license_unknown(self):
        self.r['materials'][0]['commercialUseAllowed']=None;self.assertEqual(self.check()['status'],'HOLD')
    def test_budget(self):
        self.r['budgets']['maxTextureDimension']=16;self.assertEqual(self.check()['status'],'HOLD')
    def test_camera_mismatch(self):
        self.r['review']['captures'][0]['cameraHash']='a'*64;self.assertEqual(self.check()['status'],'HOLD')
    def test_capture_wrong_asset(self):
        self.r['review']['captures'][0]['artifactSha256']='c'*64;self.assertEqual(self.check()['status'],'HOLD')
    def test_score_cannot_override_failure(self):
        self.r['review']['criticalDefects']=1;self.assertEqual(self.check()['status'],'HOLD');self.assertIsNone(self.check()['weightedPoints'])
    def test_missing_owner_approval(self):
        self.r['review']['ownerDecision']='HOLD';self.assertEqual(self.check()['status'],'HOLD')
    def test_digest_mismatch(self):
        self.r['review']['ownerEvidence']={'path':'test-evidence.txt','sha256':'a'*64};self.assertEqual(self.check()['status'],'HOLD')
    def test_path_escape(self):
        self.r['review']['ownerEvidence']={'path':'../outside','sha256':'a'*64};self.assertEqual(self.check()['status'],'HOLD')
    def test_baseline_exposure_mismatch(self):
        self.r['review']['captures'][0]['baselineSettings']['exposure']=1;self.assertEqual(self.check()['status'],'HOLD')
    def test_report_actual_errors(self):
        report=self.root/'invalid-report.json';report.write_text(json.dumps({'issues':{'numErrors':1}}))
        self.r['gltfValidation']={'path':report.name,'sha256':digest(report.read_bytes())};self.assertEqual(self.check()['status'],'HOLD')
    def test_image_actual_size_mismatch(self):
        self.r['review']['captures'][0]['width']=1279;self.r['review']['captures'][0]['baselineSettings']['width']=1279
        self.assertEqual(self.check()['status'],'HOLD')
    def test_score_below_90(self):
        self.r['review']['scores']['materials']['points']=10;self.assertEqual(self.check()['status'],'HOLD')

if __name__=='__main__':unittest.main()
