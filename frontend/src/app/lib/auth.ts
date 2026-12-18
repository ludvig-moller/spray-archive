export type User = {
  id: string;
  username: string;
};

export type FormErrors = Record<string, string[]>;

export type AuthResult = { user: User } | { errors: FormErrors };

export type LoginDetails = {
  usernameOrEmail: string;
  password: string;
};

export type RegisterDetails = {
  username: string;
  email: string;
  password: string;
};

export async function getCurrentUser(
  signal?: AbortSignal,
): Promise<User | null> {
  const response = await fetch("/api/auth/me", { signal });

  if (response.status === 401) return null;

  if (!response.ok) {
    throw new Error(`Could not load the user (status ${response.status})`);
  }

  return response.json();
}

async function sumbitAuthForm(
  url: string,
  details: LoginDetails | RegisterDetails,
): Promise<AuthResult> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(details),
  });

  if (response.ok) {
    return { user: await response.json() };
  }

  if (response.status === 400) {
    const problem: { errors: FormErrors } = await response.json();
    return { errors: problem.errors };
  }

  if (response.status === 401) {
    const problem: { detail: string } = await response.json();
    return { errors: { "": [problem.detail] } };
  }

  throw new Error(`Could not submit the form (status ${response.status})`);
}

export function login(details: LoginDetails): Promise<AuthResult> {
  return sumbitAuthForm("/api/auth/login", details);
}

export function register(details: RegisterDetails): Promise<AuthResult> {
  return sumbitAuthForm("/api/auth/register", details);
}

export async function logout(): Promise<void> {
  const response = await fetch("/api/auth/logout", { method: "POST" });

  if (!response.ok) {
    throw new Error(`Could not log out (status ${response.status})`);
  }
}
