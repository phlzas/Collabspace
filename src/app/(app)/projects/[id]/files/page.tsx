import { FileBrowser } from "@/features/files/file-browser";
export default async function ProjectFiles({params}:{params:Promise<{id:string}>}){const {id}=await params;return <FileBrowser projectId={id}/>;}
