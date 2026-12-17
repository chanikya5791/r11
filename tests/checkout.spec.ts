import {expect,test,type Page} from '@playwright/test';
import { UI, confirmDisposable, customer, customerPassword, login, product, stock } from './setup';

test.beforeAll(confirmDisposable);

async function cartWithTwo(page:Page, sku:string) {
  await page.getByRole('searchbox',{name:'Search products'}).fill(sku);
  const card=page.locator('[data-testid="product-card"][data-sku="'+sku+'"]');
  await card.getByRole('button',{name:'Add to cart'}).click();
  await card.getByRole('button',{name:'Add another (1)'}).click();
  await page.getByTestId('nav-cart').click();
  await expect(page.getByTestId('cart-total')).toHaveText('$25.00');
}

test('checkout sends quantity two to Orders and Worker reserves stock',async ({page,request})=>{
  const item=await product(request);
  const email=await customer(request);
  await login(page,UI+'/login',email,customerPassword,'Log in');
  await expect(page.getByTestId('current-user')).toHaveText(email);
  await cartWithTwo(page,item.sku);
  const ordered=page.waitForResponse(res=>res.url()===UI+'/api/orders/orders' && res.request().method()==='POST');
  await page.getByRole('button',{name:'Place order'}).click();
  const res=await ordered;
  expect(res.status()).toBe(201);
  expect(res.request().postDataJSON()).toEqual({items:[{productId:item.id,quantity:2}]});
  const result=await res.json();
  await expect(page).toHaveURL(UI+'/orders/'+result.id);
  await expect(page.getByTestId('order-total')).toHaveText('$25.00');
  await expect(page.getByTestId('order-status')).toHaveText('PROCESSED');
  await expect.poll(()=>stock(request,item.id)).toBe(3);
});

test('checkout reports when stock changed before order submission',async ({page,request})=>{
  const item=await product(request);
  const email=await customer(request);
  await login(page,UI+'/login',email,customerPassword,'Log in');
  await expect(page.getByTestId('current-user')).toHaveText(email);
  await cartWithTwo(page,item.sku);
  const changed=await request.patch(UI+'/api/catalog/products/'+item.id,{headers:item.auth,data:{stock:1}});
  expect(changed.status()).toBe(200);
  const rejected=page.waitForResponse(res=>res.url()===UI+'/api/orders/orders' && res.request().method()==='POST');
  await page.getByRole('button',{name:'Place order'}).click();
  expect((await rejected).status()).toBe(409);
  await expect(page.getByRole('alert')).toHaveText(/stock/i);
  await expect(page).toHaveURL(UI+'/cart');
  await expect.poll(()=>stock(request,item.id)).toBe(1);
});
