'use client';
import Link from 'next/link';
import {useState} from 'react';
import {Menu, X, UserRoundPlus, ArrowUpRight} from 'lucide-react';
import {AnnouncementBar} from './AnnouncementBar';
import {BrandLogo} from '@/components/branding/BrandLogo';
const links=[['Community Feed','/community'],['Face of the Week','/face-of-the-week'],['Malete vs Lagos','/malete-vs-lagos'],['Charts & Moves','/charts-moves'],['Crew & Tour','/crew-tour']];
export function Header(){const [open,setOpen]=useState(false);return <><header className="site-header"><Link href="/" className="brand"><BrandLogo className="brand-mark brand-logo-image" /><span className="brand-word"><strong>KIMNATION</strong><small>KWASU × LAGOS</small></span></Link><nav className={open?'main-nav open':'main-nav'}>{links.map(([label,href])=><Link key={href} href={href} onClick={()=>setOpen(false)}>{label}</Link>)}</nav><div className="header-actions"><Link className="login-btn" href="/join"><UserRoundPlus size={17}/> Join / Login</Link><Link className="book-btn" href="/crew-tour">Book Crew <ArrowUpRight size={17}/></Link><button className="menu-btn" onClick={()=>setOpen(!open)} aria-label="Toggle menu">{open?<X/>:<Menu/>}</button></div></header><AnnouncementBar/></>}
