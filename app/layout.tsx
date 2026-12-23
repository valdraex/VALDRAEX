import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'VALDRÆX — 2027 Life OS',manifest:'/manifest.webmanifest',icons:{icon:'/os/icon-192.png',apple:'/os/icon-192.png'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><head><link rel="stylesheet" href="/os/style.css"/><link rel="stylesheet" href="/os/life.css"/></head><body>{children}</body></html>}
