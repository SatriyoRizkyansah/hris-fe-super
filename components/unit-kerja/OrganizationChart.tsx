"use client";
import { useState } from "react";
import { ChevronRight, Maximize2, Minimize2 } from "lucide-react";
import { Modal } from "@/components/modal/Modal";
import { Button } from "@/components/ui/Button";
type Props = { year: number; units: any[]; groups: any[]; labs: any[]; selectedUnitId: string; onSelectUnit: (id: string) => void; selectedGroupId: string; onSelectGroup: (id: string) => void; };
export function OrganizationChart({year, units, groups, labs, onSelectUnit, selectedGroupId, onSelectGroup}: Props) {
 const [openedId,setOpenedId]=useState(""); const [expanded,setExpanded]=useState(false);
 const sorted=[...units].sort((a,b)=>a.kode_unit.localeCompare(b.kode_unit));
 const root=sorted.find(u=>u.kode_unit==="7.00.00") ?? sorted.find(u=>!u.parent_unit_id);
 const spi=sorted.find(u=>/pengawas(an)? intern/i.test(u.nama_unit));
 const branches=sorted.filter(u=>u.tipe_unit === "KOORDINATOR" && u.id!==root?.id&&u.id!==spi?.id&&(!u.parent_unit_id||u.parent_unit_id===root?.id));
 const childUnits=(id:string)=>sorted.filter(u=>u.parent_unit_id===id && u.tipe_unit === "SUB_KOORDINATOR");
 const opened=units.find(u=>u.id===openedId);
 const groupsFor=(id:string)=>groups.filter(g=>g.unit_kerja_id===id).sort((a,b)=>a.kode.localeCompare(b.kode));
 const shownGroups=(id:string)=>groups.filter(g=>g.id===id || g.unit_kerja_id===id).sort((a,b)=>a.kode.localeCompare(b.kode));
 const leader=(u:any)=>u?.kepala_unit_nama||"Pimpinan belum ditetapkan";
 const members=(g:any)=>(g.anggota??[]).filter((m:any)=>m.status_aktif==="AKTIF");
 const person=(m:any)=>m?.pegawai?.nama??m?.user?.nama??"Belum ditetapkan";
 const openUnit=(id:string)=>{setOpenedId(id);onSelectUnit(id);onSelectGroup("");};
 return <div className={expanded?"fixed inset-3 z-40 overflow-auto rounded-xl border bg-white p-5 shadow-2xl":"min-w-0 rounded-xl border bg-slate-50/60 p-3"}>
  <div className="mb-3 flex items-center justify-between gap-2"><p className="text-xs text-muted-foreground">Struktur {year} / Klik koordinator atau subkoordinator untuk melihat Master Kelompok yang dipetakan.</p><Button size="sm" variant="outline" onClick={()=>setExpanded(!expanded)}>{expanded?<Minimize2 size={14}/>:<Maximize2 size={14}/>} {expanded?"Perkecil":"Perbesar"}</Button></div>
  {!root?<p className="p-8 text-center text-sm">Belum ada struktur pada periode ini.</p>:<div className="mx-auto w-full max-w-[1600px] min-w-0">
   <div className="mx-auto w-full max-w-sm rounded-xl border-t-4 border-yellow-400 bg-white px-4 py-2 text-center shadow-sm"><p className="text-[10px] uppercase text-slate-500">Kepala / {root.kode_unit}</p><p className="text-sm font-bold">{root.nama_unit}</p><p className="mt-1 text-xs text-slate-600">{leader(root)}</p></div>
   <div className="relative mx-auto grid max-w-xl grid-cols-2 gap-5 px-3 py-3 before:absolute before:inset-y-0 before:left-1/2 before:border-l before:border-slate-300"><div className="self-center rounded-lg border border-dashed border-amber-300 bg-amber-50 p-2 text-center text-[11px] font-semibold">Dewan Pengawas<span className="block text-[9px] font-normal text-slate-500">Hubungan koordinasi</span></div>{spi&&<button type="button" onClick={()=>openUnit(spi.id)} className="rounded-lg border border-amber-200 bg-white p-2 text-left hover:border-amber-500"><p className="text-[10px] font-mono text-slate-500">{spi.kode_unit}</p><p className="text-[11px] font-semibold">{spi.nama_unit}</p><p className="text-[10px] text-slate-600">{leader(spi)}</p></button>}</div>
   <div className="grid grid-cols-2 gap-2 border-t border-slate-300 pt-3 md:grid-cols-3 xl:grid-cols-6">{branches.map(unit=>{
    const children=childUnits(unit.id);
    return <div key={unit.id} className="relative min-w-0 before:absolute before:-top-3 before:left-1/2 before:h-3 before:border-l before:border-slate-300">
     <button type="button" onClick={()=>openUnit(unit.id)} className="flex min-h-[106px] w-full flex-col rounded-lg border border-lime-200 border-t-4 border-t-lime-400 bg-white p-2 text-left shadow-sm hover:border-sky-400"><span className="text-[10px] font-mono text-slate-500">{/bagian umum/i.test(unit.nama_unit) ? "Kepala Bagian" : "Koordinator"} / {unit.kode_unit}{unit.kode_dpm ? " / " + unit.kode_dpm : ""}</span><span className="mt-1 text-[11px] font-bold leading-4">{unit.nama_unit}</span><span className="mt-1 text-[10px] leading-4 text-slate-600">{leader(unit)}</span><span className="mt-auto flex items-center gap-1 pt-1 text-[10px] text-sky-700">{groupsFor(unit.id).length} kelompok <ChevronRight size={11}/></span></button>
     <div className="ml-2 space-y-1 border-l border-slate-300 pl-2 pt-2">{children.length?children.map(sub=><button key={sub.id} type="button" onClick={()=>openUnit(sub.id)} className="relative block w-full rounded-md border border-blue-200 bg-white p-1.5 text-left before:absolute before:-left-2 before:top-4 before:w-2 before:border-t before:border-slate-300 hover:bg-sky-50">
       <span className="block text-[9px] font-semibold uppercase text-blue-600">{/^Subbagian/i.test(sub.nama_unit) ? "Kepala Subbagian" : /Pusat Informasi/i.test(sub.nama_unit) ? "Pimpinan kelompok" : "Subkoordinator"} / {sub.kode_unit}</span><span className="line-clamp-2 text-[11px] font-medium leading-[14px]" title={sub.nama_unit}>{sub.nama_unit.replace(/^Sub Kelompok Kerja /i, "")}</span><span className="mt-1 block truncate text-[10px] text-slate-600" title={leader(sub)}>{leader(sub)}</span><span className="mt-1 block text-[10px] text-sky-700">Lihat personel &amp; laboratorium</span>
     </button>):<p className="py-2 text-[10px] text-muted-foreground">Belum ada unit subkoordinator.</p>}</div>
    </div>;
   })}</div>
  </div>}
  <Modal open={Boolean(opened)} onClose={()=>setOpenedId("")} title={opened?.nama_unit??"Unit kerja"} description={opened?`${opened.tipe_unit === "SUB_KOORDINATOR" ? "Subkoordinator" : "Koordinator"} / ${opened.kode_unit} / Periode ${year}`:""} size="lg">
   {opened&&<div className="space-y-3"><p className="text-xs text-muted-foreground">{opened.is_kelompok_pengujian ? "Identitas kelompok ini sama dengan unit organisasi; personel dan lab ditampilkan di bawah." : "Kelompok di bawah unit ini memakai data Unit Kerja yang sama."}</p><div className="rounded-lg border bg-slate-50 p-3 text-sm"><p className="text-xs text-muted-foreground">Penanggung jawab</p><p className="font-semibold">{leader(opened)}</p></div>{shownGroups(opened.id).length?shownGroups(opened.id).map(group=>{
    const groupLabs=labs.filter(l=>(l.kelompok_id??l.kelompok?.id)===group.id);const people=members(group);
    return <details key={group.id} open={group.id===opened.id || selectedGroupId===group.id || undefined} className="rounded-lg border"><summary className="cursor-pointer p-3"><span className="text-xs font-mono text-sky-700">{group.kode}</span><span className="ml-2 text-sm font-semibold">{group.nama}</span><p className="ml-4 mt-1 text-xs text-muted-foreground">Ketua: {person(people.find((m:any)=>m.peran==="KETUA"))} / {groupLabs.length} lab / {people.length} personel</p></summary><div className="grid gap-4 border-t p-3 sm:grid-cols-2"><div><p className="mb-2 text-xs font-semibold">Laboratorium</p>{groupLabs.length?groupLabs.map(l=><p key={l.id} className="mb-1 rounded bg-slate-50 p-2 text-xs">{l.kode} / {l.nama}</p>):<p className="text-xs text-muted-foreground">Belum ada laboratorium dipetakan.</p>}</div><div><p className="mb-2 text-xs font-semibold">Personel</p>{people.length?people.map((m:any)=><p key={m.id} className="mb-1 rounded bg-slate-50 p-2 text-xs">{person(m)} / {m.peran}</p>):<p className="text-xs text-muted-foreground">Belum ada personel dipetakan.</p>}</div></div></details>;
   }):<p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Belum ada kelompok dipetakan ke unit ini pada periode {year}.</p>}</div>}
  </Modal>
 </div>;
}
