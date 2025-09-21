import { SetMetadata } from '@nestjs/common';

export const WORKSPACE_KEY = 'workspace';
export const RequireWorkspace = (workspaceParam: string = 'workspaceId') => 
  SetMetadata(WORKSPACE_KEY, workspaceParam);
