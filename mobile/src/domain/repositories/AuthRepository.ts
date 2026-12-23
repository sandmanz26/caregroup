import type {
  AuthSession,
  AuthenticatedUser,
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from '../entities/auth'

/** Auth boundary implemented by infrastructure; application/presentation depend only on this contract. */
export interface AuthRepository {
  login(input: LoginInput): Promise<AuthSession>
  register(input: RegisterInput): Promise<void>
  logout(): Promise<void>
  me(): Promise<AuthenticatedUser>
  updateProfile(input: UpdateProfileInput): Promise<AuthenticatedUser>
  changePassword(input: ChangePasswordInput): Promise<void>
}
