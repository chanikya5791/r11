import { randomUUID } from 'node:crypto';
import { expect, type APIRequestContext, type Page } from '@playwright/test';

export const UI = local(process.env.UI_URL ?? 'http://127.0.0.1:5173');
export const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'admin@shoplite.local';
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'Admin123!';
export const customerPassword = 'Password1!';

export function local(value: string) {
  const url=new URL(value);
  if (url.protocol!=='http:' || url.hostname!=='127.0.0.1' || url.username || url.password || url.pathname!=='/' || url.search || url.hash) {
    throw new Error('The synthetic tests require a loopback HTTP origin, e.g. http://127.0.0.1:5173');
  }
  return url.origin;
}

export function confirmDisposable() {
  if (process.env.ALLOW_SHOPLITE_TEST_WRITES!=='1') {
    throw new Error('Start a disposable ShopLite instance and explicitly set ALLOW_SHOPLITE_TEST_WRITES=1; these tests create test records.');
  }
}

export async function adminToken(request:APIRequestContext) {
  const res=await request.post(UI+'/api/users/auth/login',{data:{email:ADMIN_EMAIL,password:ADMIN_PASSWORD}});
  expect(res.status()).toBe(200);
  return (await res.json()).token as string;
}

export async function customer(request:APIRequestContext) {
  const email='browser-'+randomUUID()+'@test.local';
  const res=await request.post(UI+'/api/users/auth/register',{data:{email,name:'Browser Fixture',password:customerPassword}});
  expect(res.status()).toBe(201);
  return email;
}

export async function product(request:APIRequestContext) {
  const auth={authorization:'Bearer '+await adminToken(request)};
  const serial=randomUUID().slice(0,10);
  const res=await request.post(UI+'/api/catalog/products',{headers:auth,data:{sku:'UI-'+serial,name:'Browser Fixture '+serial,description:'Synthetic browser test',category:'qa',priceCents:1250,stock:5}});
  expect(res.status()).toBe(201);
  return {...await res.json(),auth} as {id:string;sku:string;name:string;auth:{authorization:string}};
}

export async function stock(request:APIRequestContext, id:string) {
  const res=await request.get(UI+'/api/catalog/products/'+id+'/stock');
  expect(res.status()).toBe(200);
  return (await res.json()).stock as number;
}

export async function login(page:Page,url:string,email:string,password:string,button:string) {
  await page.goto(url);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button',{name:button,exact:true}).click();
}
