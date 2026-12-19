import { IsString } from 'class-validator';

export class VerifyRegisterDto {
  @IsString()
  registrationToken: string;

  @IsString()
  code: string;
}
