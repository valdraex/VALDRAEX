import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'VALDRÆX · Discipline OS',manifest:'/manifest.webmanifest',icons:{icon:'/os/icon-192.png',apple:'/os/icon-192.png'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><head><link rel="stylesheet" href="/os/style.css"/></head><body>{children}</body></html>}
