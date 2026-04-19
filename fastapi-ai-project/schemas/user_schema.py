from pydantic import BaseModel


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserLogin(BaseModel):
    username: str
    password: str


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str
    confirm_new_password: str


class UserSignup(BaseModel):
    username: str
    password1: str
    password2: str
    firstname: str
    lastname: str
    email: str

    @property
    def password(self) -> str:
        return self.password1
