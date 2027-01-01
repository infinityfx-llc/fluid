import { Autocomplete, FluidProvider, Icon, type FluidConfig } from '@infinityfx/fluid';
import { createStyles } from '@infinityfx/fluid/css';
import { useFluid } from '@infinityfx/fluid/hooks';
import { mixColors } from '@infinityfx/fluid/utils';

// A single unresolved re-export can turn the whole union into any.
type PublicTypes = FluidConfig | typeof Autocomplete | typeof FluidProvider |
    typeof Icon | typeof createStyles | typeof useFluid | typeof mixColors;
type ExpectFalse<T extends false> = T;
export type Resolved = ExpectFalse<0 extends (1 & PublicTypes) ? true : false>;
