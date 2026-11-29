import {lazy,Suspense,type ComponentType} from 'react';

// Scene modules remain lazy, with a client-only entry instead of a framework
// server runtime. Their existing loading overlays cover the initial import.
export default function dynamic<P extends object>(loader:()=>Promise<{default:ComponentType<P>}>,_options?:{ssr?:boolean}){
 const Component=lazy(loader) as ComponentType<P>;
 return function LazyScene(props:P){return <Suspense fallback={null}><Component {...props}/></Suspense>;};
}
