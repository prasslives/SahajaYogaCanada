/**
 * Where local events happen when nobody says otherwise. Shared by the event
 * list reader and the Directions button.
 */
export const HOME_CENTER = {
  name: 'Brampton Center',
  city: 'Brampton',
  /** Street address. Until it is filled in, Directions stays hidden rather than guessing. */
  address: '',
};

export const isSelfRealization = (title: string) => /self[\s-]*reali[sz]ation/i.test(title);
