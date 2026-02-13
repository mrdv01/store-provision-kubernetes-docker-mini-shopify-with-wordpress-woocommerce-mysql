FROM wordpress:latest

# Install WP-CLI and MySQL client
RUN apt-get update && \
    apt-get install -y --no-install-recommends less mariadb-client curl unzip && \
    curl -O https://raw.githubusercontent.com/wp-cli/builds/gh-pages/phar/wp-cli.phar && \
    chmod +x wp-cli.phar && \
    mv wp-cli.phar /usr/local/bin/wp && \
    rm -rf /var/lib/apt/lists/*

# Pre-download WooCommerce plugin during build (avoids runtime network dependency)
RUN mkdir -p /opt/woocommerce-plugin && \
    curl -L -o /opt/woocommerce-plugin/woocommerce.zip \
    https://downloads.wordpress.org/plugin/woocommerce.latest-stable.zip

WORKDIR /var/www/html

COPY setup.sh /setup.sh
# Fix Windows line endings and make executable
RUN sed -i 's/\r$//' /setup.sh && chmod +x /setup.sh

ENTRYPOINT ["/setup.sh"]
