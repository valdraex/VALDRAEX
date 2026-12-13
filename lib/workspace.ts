import type {WorkspaceValue} from './records';

export type WorkspaceAdapter = {
  recordTask?: (date:string,task:string,value:string) => Promise<void>;
  refresh?: () => void;
  save: (key: string, value: WorkspaceValue, previous?: WorkspaceValue) => Promise<void>;
  imagePut: (key: string, file: Blob) => Promise<unknown>;
  imageGet: (key: string) => Promise<Blob>;
};

export type WorkspaceCredentials = {
  email: string;
  password: string;
  mode: 'Sign in' | 'Create account' | 'Reset password' | 'Update password';
};

declare global {
  interface Window {
    vxClock?: (ms?:number) => void;
    vxAuth?: (credentials?: WorkspaceCredentials) => Promise<unknown>;
    vxAuthMethod?: 'email' | 'google';
    vxAuthMode?: WorkspaceCredentials['mode'];
    vxAuthenticated?: boolean;
    vxSwitch?: (uid: string | null, adapter: WorkspaceAdapter | null, records?: Record<string, WorkspaceValue>, readOnly?: boolean) => void;
    vxUpdate?: (uid: string, key: string, value: WorkspaceValue) => void;
    vxMerge?: (uid: string, records: Record<string, WorkspaceValue>) => void;
  }
}
