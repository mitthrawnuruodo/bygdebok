import { Link, useSearchParams } from 'react-router';

export interface Option {
  /** An empty value is the default and is left out of the URL. */
  value: string;
  label: string;
}

interface Props {
  label: string;
  param: string;
  options: Option[];
}

/** Filter or sort options, kept in the URL as a search parameter. */
export function OptionLinks({ label, param, options }: Props) {
  const [params] = useSearchParams();
  const current = options.find(({ value }) => value === params.get(param)) ?? options[0];

  const linkTo = (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(param, value);
    else next.delete(param);
    return { search: next.toString() };
  };

  return (
    <div className="options" role="group" aria-label={label}>
      <span className="label" aria-hidden="true">{label}</span>
      {options.map((option) => (
        <Link
          key={option.value}
          to={linkTo(option.value)}
          preventScrollReset
          aria-current={option === current ? 'true' : undefined}
        >
          {option.label}
        </Link>
      ))}
    </div>
  );
}
