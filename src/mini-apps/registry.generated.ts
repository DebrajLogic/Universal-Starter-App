// AUTO-GENERATED FILE. DO NOT EDIT BY HAND.
// Recreated by scripts/generate-mini-app-registry.mjs before dev and build.
import type { ComponentType, ReactNode } from 'react';
import MiniApp_blog_0 from './blog/app';
import MiniApp_content_library_1 from './content-library/index';
import MiniApp_ecommerce_2 from './ecommerce/app';
import MiniAppLayout_ecommerce_2 from './ecommerce/layout';
import MiniApp_guitar_simulator_3 from './guitar-simulator/index';
import MiniApp_resource_hub_4 from './resource-hub/index';
import MiniApp_saas_5 from './saas/app';
import MiniApp_whiteboard_6 from './whiteboard/index';

export const MINI_APP_REGISTRY: Record<string, ComponentType<{ slug?: string[] }>> = {
  'blog': MiniApp_blog_0,
  'content-library': MiniApp_content_library_1,
  'content_library': MiniApp_content_library_1,
  'ecommerce': MiniApp_ecommerce_2,
  'guitar-simulator': MiniApp_guitar_simulator_3,
  'resource-hub': MiniApp_resource_hub_4,
  'resource_hub': MiniApp_resource_hub_4,
  'saas': MiniApp_saas_5,
  'whiteboard': MiniApp_whiteboard_6,
};

export const MINI_APP_LAYOUT_REGISTRY: Record<string, ComponentType<{ children: ReactNode }>> = {
  'ecommerce': MiniAppLayout_ecommerce_2,
};
