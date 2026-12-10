export const schoolArt = [
 {id:'school-union', title:'宣传品设计展示', x:-14, pages:[54,55,56]},
 {id:'school-life', title:'摄影作品', x:14, pages:[59]},
].map(group=>({...group,pages:group.pages.map((id,index)=>({
 number:index+1, width:1920, height:1080, projectTitle:group.title,
 alt:group.title+' '+(index+1),
 src:import.meta.env.BASE_URL+'projects/work/school-'+id+'.png',
 fullSrc:import.meta.env.BASE_URL+'projects/work/school-'+id+'-full.png',
}))}));
