// Adapted from shadcn/ui Kbd (new-york-v4, MIT) with the workspace theme.
import type {ComponentProps} from 'react';

export function Kbd({className='', ...props}:ComponentProps<'kbd'>){
  return <kbd data-slot="kbd" className={'vx-key '+className} {...props}/>;
}
export function KbdGroup({className='', ...props}:ComponentProps<'kbd'>){
  return <kbd data-slot="kbd-group" className={'vx-key-group '+className} {...props}/>;
}
