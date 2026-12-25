"""Cloud Blender worker; run only inside an approved paid private session.
Send prepared GLBs, not the original input manifest, source plans or photos.
Pass the prepared receipt as args via pch blender run.
"""
import bpy, hashlib, os, time
from mathutils import Vector
receipt=args
assert receipt["schemaVersion"]=="private-cloud-render-prepared-v1" and receipt["publicPublish"] is False
bpy.ops.wm.read_factory_settings(use_empty=True)
t=time.monotonic(); active=[]
for item in receipt["inputs"]:
    path="/work/"+item["name"]
    assert os.path.basename(path)==item["name"] and item["name"].endswith(".glb")
    assert hashlib.sha256(open(path,"rb").read()).hexdigest()==item["preparedSha256"]
    before=set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    objects=set(bpy.context.scene.objects)-before
    roots=[o for o in objects if o.parent is None]
    assert sorted(o.name for o in roots)==sorted(item["activeRootNames"]), [o.name for o in roots]
    mesh_count=sum(o.type=="MESH" for o in objects)
    assert mesh_count==item["activeMeshNodes"], (mesh_count,item["activeMeshNodes"])
    active.extend(objects)
import_s=time.monotonic()-t
scene=bpy.context.scene
def xyz(v):return (v[0],-v[2],v[1])
def aim(o,p):o.rotation_euler=(Vector(xyz(p))-o.location).to_track_quat("-Z","Y").to_euler()
c=receipt["camera"];bpy.ops.object.camera_add(location=xyz(c["locationXYZ"]));cam=bpy.context.object;aim(cam,c["targetXYZ"]);cam.data.lens=c["lensMm"];cam.data.clip_start=.045;scene.camera=cam
for k,l in enumerate(receipt["lights"]):
    d=bpy.data.lights.new("Render-only area "+str(k),"AREA");d.energy=l["watts"];d.shape="DISK";d.size=l["sizeM"];d.color=l["color"];o=bpy.data.objects.new(d.name,d);scene.collection.objects.link(o);o.location=xyz(l["locationXYZ"]);aim(o,l["targetXYZ"])
world=bpy.data.worlds.new("Render-only neutral world");scene.world=world;world.use_nodes=True;calibration=receipt.get("world",{"color":[.36,.40,.46],"strength":.4,"exposureEV":0});world.node_tree.nodes["Background"].inputs["Color"].default_value=(*calibration["color"],1);world.node_tree.nodes["Background"].inputs["Strength"].default_value=calibration["strength"]
r=receipt["render"];scene.render.engine="CYCLES";scene.cycles.samples=r["samples"];scene.cycles.use_denoising=True;scene.cycles.device="GPU";scene.render.resolution_x,scene.render.resolution_y=r["resolution"];scene.render.resolution_percentage=100;scene.render.image_settings.file_format="PNG";scene.view_settings.view_transform="AgX";scene.view_settings.exposure=calibration["exposureEV"];scene.frame_start=scene.frame_end=1
bpy.ops.file.pack_all();scene.render.filepath="/work/private-preview.png";bpy.ops.wm.save_as_mainfile(filepath="/work/private-render.blend")
result={"sourceReceiptSha256":receipt["sourceReceiptSha256"],"inputHashes":[x["preparedSha256"] for x in receipt["inputs"]],"activeMeshNodes":sum(o.type=="MESH" for o in active),"importSeconds":import_s,"prepareSeconds":time.monotonic()-t,"packedImages":sum(bool(i.packed_file) for i in bpy.data.images),"output":"private-render.blend","publicPublish":False}
