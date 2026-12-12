import type {ComponentProps} from 'react';
export function Skeleton({className='',...props}:ComponentProps<'div'>){
 return <div data-slot="skeleton" className={'animate-pulse rounded-md bg-neutral-800 '+className} {...props}/>
}
