const $ = id => document.getElementById(id);
const money = k => k == null ? "—" : new Intl.NumberFormat("ru-RU", {style:"currency",currency:"RUB",maximumFractionDigits:k%100===0?0:2,minimumFractionDigits:k%100===0?0:2}).format(k/100);
const states = {
 received: {step:0,title:"Заявка принята",action:"Действий от вас не требуется",copy:"Заявка зарегистрирована. Специалист проверит позиции и начнёт подбор.",next:"Дождаться начала подбора",nextCopy:"После проверки начнётся подбор товаров у поставщиков.",payment:"Не оплачено"},
 matching: {step:1,title:"Подбор товаров",action:"Действий от вас не требуется",copy:"Подобрано 9 из 10 позиций. Специалист уточняет оставшуюся позицию и сроки отгрузки.",next:"Дождаться подбора",nextCopy:"После уточнения оставшегося товара будет подготовлено предложение. Счёт ниже — учебный, только по оценённым позициям.",payment:"Не оплачено"},
 offer: {step:2,title:"Предложение готово частично",action:"Требуется решение покупателя",copy:"Доступно предложение по 9 позициям. Можно согласовать частичную поставку или дождаться десятой позиции.",next:"Проверить предложение",nextCopy:"Сверьте товары, количества, сроки и сумму. В демо согласование не отправляет запрос.",payment:"Не оплачено"},
 paid: {step:3,title:"Частичная поставка в работе",action:"Ожидайте отгрузку",copy:"Демо: покупатель согласовал и оплатил 9 оценённых позиций. Десятая остаётся в подборе, в счёт не включена.",next:"Дождаться отгрузки",nextCopy:"Сроки в строках отсчитываются после оплаты. Десятая позиция будет предложена отдельно.",payment:"Оплачено частично (демо)"}
};
const steps=["Принята","Подбор","Предложение","Поставка"];
let order, current="matching", filter="all";
const el=(name,cls,text)=>{const e=document.createElement(name);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
function applyTheme(theme){document.documentElement.dataset.theme=theme;const dark=theme==="dark";$("theme").setAttribute("aria-pressed",String(dark));$("theme").setAttribute("aria-label",dark?"Светлая тема":"Тёмная тема");try{localStorage.setItem("buyer-theme",theme)}catch{}}
try{applyTheme(localStorage.getItem("buyer-theme")||"light")}catch{applyTheme("light")}
$("theme").addEventListener("click",()=>applyTheme(document.documentElement.dataset.theme==="dark"?"light":"dark"));
function visibleItems(){return order.items.map(item=>current==="received"?{...item,supplierName:null,supplierSku:null,unitPriceKopecks:null,lineTotalKopecks:null,shippingEta:null,status:"pending"}:item)}
function render(){if(!order)return;const s=states[current],items=visibleItems(),matched=items.filter(i=>i.status==="matched"),pending=items.filter(i=>i.status==="pending"),sum=matched.reduce((n,i)=>n+i.lineTotalKopecks,0); 
 $("status-title").textContent=s.title;$("action-label").textContent=s.action;$("status-copy").textContent=s.copy;$("next-title").textContent=s.next;$("next-copy").textContent=s.nextCopy;$("payment").textContent=s.payment;
 const stepElements=steps.map((name,i)=>{let li=el("li");li.dataset.state=i<s.step?"done":i===s.step?"current":"future";if(i===s.step)li.setAttribute("aria-current","step");li.append(el("span","step-icon",i<s.step?"✓":i+1));let d=el("div");d.append(el("b",null,name),el("small",null,i<s.step?"Завершено":i===s.step?"Сейчас":"Далее"));li.append(d);return li});$("steps").replaceChildren(...stepElements);
 $("total-count").textContent=items.length;$("all-n").textContent=items.length;$("matched-n").textContent=matched.length;$("pending-n").textContent=pending.length;$("coverage").textContent=matched.length+" из "+items.length+" подобрано";$("priced").textContent=matched.length+" из "+items.length;$("total").textContent=matched.length?money(sum):"Не рассчитана";
 $("price-note").textContent=matched.length?"Только оценённые позиции. Итог по всей заявке может измениться.":"Цены появятся после подбора поставщиков.";
 $("exception-title").textContent=pending.length===1?"1 позиция ожидает подбора":pending.length+" позиций ожидают подбора";$("exception-copy").textContent="Не включены в стоимость, цена пока неизвестна.";
 $("invoice-note").textContent=current==="received"?"Счёт ещё не сформирован в этом сценарии; ссылка открывает предоставленный учебный пример.":"Учебный счёт по девяти оценённым позициям.";
 $("table-note").textContent="Всего оценено "+matched.length+" из "+items.length+" позиций";$("table-total").textContent=matched.length?money(sum):"Пока без суммы";
 const q=$("search").value.trim().toLocaleLowerCase("ru");const rows=items.filter(i=>(filter==="all"||i.status===filter)&&(!q||[i.clientName,i.supplierName,i.supplierSku].some(v=>v?.toLocaleLowerCase("ru").includes(q))));
 $("rows").replaceChildren(...rows.map(i=>{const tr=el("tr",i.status==="pending"?"pending":"");tr.dataset.itemId=i.id;let main=el("td");main.append(el("span","name",i.id+". "+i.clientName),el("span","supplier-label",i.supplierName?"Предложение поставщика":"Подбор"),el("span","supplier",i.supplierName?i.supplierName+" · "+i.supplierSku:"Ожидает предложения"));tr.append(main);
 for(const [label,content,cls] of [["Количество",i.quantity+" "+i.unit,"number"],["Цена",money(i.unitPriceKopecks),"number"],["Сумма",money(i.lineTotalKopecks),"number"],["Отгрузка",i.shippingEta||"Уточняется",""]]){let td=el("td",cls,content);td.dataset.label=label;tr.append(td)}return tr}));
 $("empty").hidden=rows.length!==0;$("list-count").textContent="Показано "+rows.length+" из "+items.length;document.querySelectorAll("[data-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.filter===filter)));
}
async function start(){try{const r=await fetch("./order.json");if(!r.ok)throw Error("HTTP "+r.status);order=await r.json();$("order-title").textContent="№"+order.number;$("buyer").textContent=order.payer.name;const payer=[["Наименование",order.payer.name],["ИНН",order.payer.inn],["КПП",order.payer.kpp],["Адрес",order.payer.address],["Email",order.payer.email]];$("payer-data").replaceChildren(...payer.map(([k,v])=>{let d=el("div");d.append(el("dt",null,k),el("dd",null,v));return d}));render()}catch(e){$("status-title").textContent="Не удалось загрузить заявку";$("status-copy").textContent="Обновите страницу или проверьте локальный сервер.";console.error(e)}}
$("scenario").addEventListener("change",e=>{current=e.target.value;filter="all";$("search").value="";render()});
$("search").addEventListener("input",render);
document.querySelectorAll("[data-filter]").forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.filter;render()}));
$("show-pending").addEventListener("click",()=>{filter="pending";$("search").value="";render();$("items").scrollIntoView({block:"start"});document.querySelector('[data-filter="pending"]').focus({preventScroll:true})});
start();
