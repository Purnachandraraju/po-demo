const cds = require('@sap/cds');

module.exports = cds.service.impl(async function () {
    const LOG = cds.log('po-info-agent');

    // Suppress default generic CAP prompt; AGENTS.md is automatically mounted
    this.on('buildSystemPrompt', async () => '');

    let _poService;
    const getPoService = async () => {
        if (!_poService) {
            _poService = await cds.connect.to('API_PURCHASEORDER_PROCESS_SRV_0001');
        }
        return _poService;
    };

    const fetchPurchaseOrder = async (poNumber) => {
        const poSrv = await getPoService();
        const { A_PurchaseOrder, A_PurchaseOrderItem } = poSrv.entities;

        const [header, items] = await Promise.all([
            poSrv.run(SELECT.one.from(A_PurchaseOrder).where({ PurchaseOrder: poNumber })),
            poSrv.run(SELECT.from(A_PurchaseOrderItem).where({ PurchaseOrder: poNumber }))
        ]);

        return { header, items: items || [] };
    };

    this.on('getPurchaseOrderInfo', async (req) => {
        const rawId = req.data.purchaseOrder ?? req.data.PurchaseOrder ?? req.data.poId;
        const poNumber = typeof rawId === 'string' ? rawId.trim() : String(rawId || '').trim();

        if (!poNumber) {
            return req.error(400, 'Parameter "purchaseOrder" (PO ID) is required');
        }

        LOG.info(`Fetching Purchase Order info for PO: ${poNumber}`);
        const { header, items } = await fetchPurchaseOrder(poNumber);

        if (!header && items.length === 0) {
            return req.error(404, `Purchase Order ${poNumber} was not found in SAP S/4HANA`);
        }

        const totalOrderedAmount = items.reduce(
            (sum, item) => sum + (Number(item.OrderQuantity || 0) * Number(item.NetPriceAmount || 0)),
            0
        );

        const mappedItems = items.map((item) => ({
            PurchaseOrderItem: item.PurchaseOrderItem || '',
            Material: item.Material || '',
            PurchaseOrderItemText: item.PurchaseOrderItemText || '',
            OrderQuantity: Number(item.OrderQuantity || 0),
            PurchaseOrderQuantityUnit: item.PurchaseOrderQuantityUnit || '',
            NetPriceAmount: Number(item.NetPriceAmount || 0),
            DocumentCurrency: item.DocumentCurrency || header?.DocumentCurrency || '',
            Plant: item.Plant || ''
        }));

        return {
            PurchaseOrder: header?.PurchaseOrder || poNumber,
            PurchaseOrderType: header?.PurchaseOrderType || '',
            Supplier: header?.Supplier || '',
            CompanyCode: header?.CompanyCode || '',
            PurchasingOrganization: header?.PurchasingOrganization || '',
            PurchasingGroup: header?.PurchasingGroup || '',
            PurchaseOrderDate: header?.PurchaseOrderDate || null,
            DocumentCurrency: header?.DocumentCurrency || mappedItems[0]?.DocumentCurrency || '',
            TotalOrderedAmount: Number(totalOrderedAmount.toFixed(2)),
            items: mappedItems
        };
    });

    this.on('READ', 'PurchaseOrders', async (req) => (await getPoService()).run(req.query));
    this.on('READ', 'PurchaseOrderItems', async (req) => (await getPoService()).run(req.query));
});
