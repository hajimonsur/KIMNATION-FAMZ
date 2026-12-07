import {ReactNode} from 'react';
export function PageIntro({eyebrow,title,accent,copy,children}:{eyebrow:string;title:string;accent?:string;copy:string;children?:ReactNode}){return <section className="page-intro wrap"><p className="eyebrow">{eyebrow}</p><h1>{title} <em>{accent}</em></h1><p>{copy}</p>{children}</section>}
