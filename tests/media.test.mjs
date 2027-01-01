import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";

const hooks = registerHooks({
  resolve(name, context, next) {
    if (name === "@/lib/auth" || name === "@/lib/supabase/server") {
      const code = "export const getAdminSession=()=>globalThis.actor; export const createClient=()=>globalThis.database;";
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(code) };
    }
    if (name.startsWith("@/lib/")) return next(new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href, context);
    return next(name, context);
  },
});
const { POST } = await import("../src/app/api/admin/media/route.ts");
const { maxBytes, homePhoto, photoPatch, placements, originals } = await import("../src/lib/media.ts");
hooks.deregister();

function mock(role, reject = false) {
  const files = new Map();
  globalThis.actor = role ? { roles: [role], userId: role } : null;
  globalThis.database = {
    storage: { from(bucket) {
      assert.equal(bucket, "crave-media");
      return {
        upload(path, bytes, options) {
          assert.equal(options.upsert, false);
          assert.ok(!files.has(path));
          files.set(path, bytes);
          return {error:null};
        },
        getPublicUrl(path) {return {data:{publicUrl:"https://example.test/" + path}};},
        remove(paths) {for(const path of paths) files.delete(path);},
      };
    }},
    from(table) {
      assert.equal(table, "media_assets");
      return { insert(row) {
        return { select() {
          return { single: () => reject ? {error:{code:"42501"}} : {data:row} };
        }};
      }};
    },
  };
  return files;
}

function upload(bytes, collection="food") {
  const form = new FormData();
  form.set("collection", collection);
  form.set("alt", "  Example  ");
  form.set("file",new File([bytes],"test.jpg",{type:"image/jpeg"}));
  return POST(new Request("http://localhost/api/admin/media",{method:"POST",body:form}));
}

test("media access and validation precede storage writes", async () => {
  mock(null);
  assert.equal((await upload("bad")).status,401);
  mock("staff");
  assert.equal((await upload("bad")).status,403);
  const files = mock("owner");
  assert.equal((await upload("bad")).status,415);
  assert.equal((await upload("bad","unknown")).status,400);
  assert.equal((await upload(Buffer.alloc(maxBytes+1))).status,413);
  assert.equal(files.size,0);
});

test("all advertised photo formats are decoded, SVG becomes PNG and reuploads are unique", async () => {
  const files = mock("manager");
  const bytes=readFileSync("public/images/category-pizza.jpg");
  for(const input of [bytes,bytes,await sharp(bytes).png().toBuffer(),await sharp(bytes).webp().toBuffer(),
    '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="30"><rect width="80" height="30"/></svg>']){
    const response=await upload(input);
    assert.equal(response.status,201);
    const row=await response.json();
    const result=await sharp(files.get(row.storage_path)).metadata();
    assert.equal(row.alt_text,"Example");
    assert.equal(row.uploaded_by,"manager");
    assert.equal(row.width,result.width);
    assert.equal(row.mime_type,"image/"+result.format);
    if(typeof input==="string")assert.equal(result.format,"png");
  }
  assert.equal(files.size,5);
});

test("metadata rejection cleans up only the new upload", async () => {
  const files=mock("owner",true);
  assert.equal((await upload(readFileSync("public/images/category-momos.jpg"))).status,502);
  assert.equal(files.size,0);
});

test("replacing one homepage photo preserves the other slots and text",()=>{
  const before={heading:"Original",right_image_url:"existing.jpg"};
  const replacement=photoPatch({table:"website_sections",key:"left"},originals[1],before);
  assert.equal(replacement.published_content.heading,"Original");
  assert.equal(homePhoto(replacement,placements[0]).src,originals[1].public_url);
  assert.equal(homePhoto(replacement,placements[2]).src,"existing.jpg");
  assert.equal(homePhoto(undefined,placements[0]).src,originals[0].public_url);
  for(const table of ["menu_items","categories"])assert.deepEqual(photoPatch({table},originals[0]),{image_url:originals[0].public_url});
});
