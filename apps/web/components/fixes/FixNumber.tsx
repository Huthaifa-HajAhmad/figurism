import React from 'react';

/** The look of a number in the list and in the figure: a round sign with one corner that points to its place. */
export const NUMBER_CLASS = 'grid h-6 w-6 place-items-center rounded-full rounded-bl-xs bg-warning text-xs font-semibold text-text-inverse';

export const FixNumber = ({ number }: { number: number }) => <b className={NUMBER_CLASS}>{number}</b>;
