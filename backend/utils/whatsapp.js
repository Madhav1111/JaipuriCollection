const sendWhatsAppNotification = async (order) => {
  try {
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    const adminPhone = "918872154985";

    if (!phoneNumberId || !accessToken) {
      console.error("WhatsApp environment variables are missing.");
      return;
    }

    const customer = order.deliveryAddress;

    const items = order.items
      .map(
        (item) =>
          `${item.name} x ${item.quantity} (${item.selectedSize || "Standard"})`
      )
      .join(", ");

    const parameters = [
      String(order._id),
      String(customer.fullName),
      String(customer.phone),
      items,
      String(order.subtotal),
      String(order.paymentMethod).toUpperCase(),
      String(order.paymentStatus).toUpperCase(),
    ];

    const response = await fetch(
      `https://graph.facebook.com/v23.0/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: adminPhone,
          type: "template",
          template: {
            name: "order_notification",
            language: {
              code: "en",
            },
            components: [
              {
                type: "body",
                parameters: parameters.map((value) => ({
                  type: "text",
                  text: value,
                })),
              },
            ],
          },
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("WhatsApp API error:", data);
      return;
    }

    console.log("WhatsApp notification sent:", data.messages?.[0]?.id);
  } catch (error) {
    console.error("WhatsApp notification error:", error);
  }
};

module.exports = sendWhatsAppNotification;