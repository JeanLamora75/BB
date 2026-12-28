// Native structuredClone is available in the supported Node >=22 and modern browsers.
// Keep the ES-only compiler library rather than importing unrelated DOM globals.
declare function structuredClone<T>(value: T): T;
